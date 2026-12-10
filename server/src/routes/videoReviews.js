import crypto from 'node:crypto'
import fs from 'node:fs/promises'
import path from 'node:path'
import express from 'express'
import multer from 'multer'
import mongoose from 'mongoose'
import { VideoTestimonial } from '../models/index.js'
import { asyncHandler, HttpError } from '../lib/errors.js'
import { listEnvelope, parsePagination } from '../lib/pagination.js'
import { writeAudit } from '../lib/audit.js'
import { requireAdmin, requireCsrf } from '../middleware/auth.js'

const VIDEO_LIMIT = 100 * 1024 * 1024
const webmSignature = Buffer.from([0x1a, 0x45, 0xdf, 0xa3])
const videoStorage = multer.diskStorage({
  destination(req, _file, callback) {
    const directory = req.videoUploadDirectory || req.app.locals.videoUploadDir
    fs.mkdir(directory, { recursive: true })
      .then(() => callback(null, directory))
      .catch(callback)
  },
  filename(_req, _file, callback) {
    callback(null, `${crypto.randomUUID()}.upload`)
  },
})

export async function detectVideoType(filePath, mimeType, originalName) {
  const handle = await fs.open(filePath, 'r')
  try {
    const header = Buffer.alloc(4096)
    const { bytesRead } = await handle.read(header, 0, header.length, 0)
    const prefix = header.subarray(0, bytesRead)
    const normalizedMime = String(mimeType || '').toLowerCase().trim()
    const extension = path.extname(String(originalName || '')).toLowerCase()
    let type = null

    if (prefix.length >= 12 && prefix.toString('ascii', 4, 8) === 'ftyp') {
      type = { ext: '.mp4', mimeType: 'video/mp4' }
    } else if (prefix.length >= 8 && prefix.subarray(0, 4).equals(webmSignature) &&
      prefix.includes(Buffer.from('webm', 'ascii'))) {
      type = { ext: '.webm', mimeType: 'video/webm' }
    }

    if (!type || !['.mp4', '.webm'].includes(extension) || type.ext !== extension) return null
    if (normalizedMime && normalizedMime !== 'application/octet-stream' &&
      normalizedMime !== type.mimeType) return null
    return type
  } finally {
    await handle.close()
  }
}

function publicRecord(record) {
  return {
    id: String(record._id || record.id),
    customerName: record.customerName || '',
    eventType: record.eventType || '',
    videoUrl: record.videoUrl,
    posterUrl: record.posterUrl || '',
    mimeType: record.mimeType,
    duration: Number.isFinite(record.duration) ? record.duration : null,
  }
}

function adminRecord(record) {
  return {
    ...publicRecord(record),
    size: record.size,
    isPublished: record.isPublished,
    createdAt: record.createdAt,
  }
}

function validatePosterUrl(value) {
  const url = String(value || '').trim()
  if (!url) return ''
  if (url.length > 1000 || /[\u0000-\u001f]/.test(url)) {
    throw new HttpError(422, 'The poster image URL is invalid', 'validation_error', {
      posterUrl: 'Enter a valid uploaded or HTTPS image URL',
    })
  }
  if (/^\/uploads\/[a-z0-9._-]+$/i.test(url)) return url
  try {
    const parsed = new URL(url)
    if (parsed.protocol === 'https:') return url
  } catch {
    // The validation response below covers non-URL input.
  }
  throw new HttpError(422, 'The poster image URL is invalid', 'validation_error', {
    posterUrl: 'Enter a valid uploaded or HTTPS image URL',
  })
}

export function receiveVideo(req, res, next) {
  multer({
    storage: videoStorage,
    limits: {
      fileSize: Math.min(req.app.locals.config.maxVideoUploadBytes, VIDEO_LIMIT),
      files: 1,
      fields: 4,
      parts: 5,
    },
  }).single('file')(req, res, (error) => {
    if (error instanceof multer.MulterError && error.code === 'LIMIT_FILE_SIZE') {
      return next(new HttpError(413, 'Video exceeds the 100 MB upload limit', 'upload_too_large'))
    }
    if (error instanceof multer.MulterError) {
      return next(new HttpError(400, 'Invalid video upload request', 'upload_invalid'))
    }
    return next(error)
  })
}

const router = express.Router()
router.use(requireAdmin)

router.get('/', asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query)
  const [records, total] = await Promise.all([
    VideoTestimonial.find().sort({ createdAt: -1, _id: -1 }).skip(skip).limit(limit).lean(),
    VideoTestimonial.countDocuments(),
  ])
  return res.json(listEnvelope(records.map(adminRecord), page, limit, total, true))
}))

router.post('/', requireCsrf, receiveVideo, asyncHandler(async (req, res) => {
  const file = req.file
  if (!file) throw new HttpError(400, 'Choose an MP4 or WebM video to upload', 'upload_missing')

  let finalPath = ''
  let createdRecord
  try {
    const type = await detectVideoType(file.path, file.mimetype, file.originalname)
    if (!type) throw new HttpError(415, 'Only valid MP4 and WebM videos are accepted', 'unsupported_video')
    const storageKey = `${crypto.randomUUID()}${type.ext}`
    finalPath = path.join(req.app.locals.videoUploadDir, storageKey)
    await fs.chmod(file.path, 0o640)
    await fs.rename(file.path, finalPath)

    const customerName = String(req.body.customerName || '').trim()
    const eventType = String(req.body.eventType || '').trim()
    if (customerName.length > 120 || eventType.length > 120) {
      throw new HttpError(422, 'Customer name or event type is too long', 'validation_error')
    }
    const rawDuration = req.body.duration
    const duration = rawDuration === undefined || rawDuration === ''
      ? null
      : Number(rawDuration)
    if (duration !== null && (!Number.isFinite(duration) || duration < 0 || duration > 86400)) {
      throw new HttpError(422, 'Video duration is invalid', 'validation_error', {
        duration: 'Duration must be between 0 and 24 hours',
      })
    }

    const record = await VideoTestimonial.create({
      customerName,
      eventType,
      videoUrl: `/video-uploads/${storageKey}`,
      storageKey,
      posterUrl: validatePosterUrl(req.body.posterUrl),
      mimeType: type.mimeType,
      size: file.size,
      duration,
      isPublished: true,
    })
    createdRecord = record
    await writeAudit(req, 'upload', 'video-review', record._id, {
      storageKey,
      size: file.size,
      mimeType: type.mimeType,
    })
    return res.status(201).json({ data: adminRecord(record) })
  } catch (error) {
    if (createdRecord?._id) await VideoTestimonial.findByIdAndDelete(createdRecord._id)
    await Promise.all([file.path, finalPath].filter(Boolean).map(async (target) => {
      try {
        await fs.unlink(target)
      } catch (unlinkError) {
        if (unlinkError.code !== 'ENOENT') throw unlinkError
      }
    }))
    throw error
  }
}))

router.delete('/:id', requireCsrf, asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    throw new HttpError(400, 'Invalid video review id', 'invalid_id')
  }
  const record = await VideoTestimonial.findById(req.params.id)
  if (!record) throw new HttpError(404, 'Video review was not found', 'not_found')
  const storageKey = String(record.storageKey || '')
  if (!/^[0-9a-f-]{36}\.(?:mp4|webm)$/i.test(storageKey) || path.basename(storageKey) !== storageKey) {
    throw new HttpError(409, 'Video storage reference is invalid; the record was not deleted', 'storage_reference_invalid')
  }

  const recordId = String(record._id)
  await VideoTestimonial.findByIdAndDelete(recordId)
  try {
    await fs.unlink(path.join(req.app.locals.videoUploadDir, storageKey))
  } catch (error) {
    if (error.code !== 'ENOENT') throw error
  }
  await writeAudit(req, 'delete', 'video-review', recordId, { storageKey })
  return res.json({ data: { id: recordId, deleted: true } })
}))

export const adminVideoReviewsRouter = router

export const publicVideoReviewsRouter = express.Router()
publicVideoReviewsRouter.get('/', asyncHandler(async (_req, res) => {
  res.set('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate')
  const { page, limit, skip } = parsePagination(_req.query)
  const [records, total] = await Promise.all([
    VideoTestimonial.find({ isPublished: true }).sort({ createdAt: -1, _id: -1 }).skip(skip).limit(limit).lean(),
    VideoTestimonial.countDocuments({ isPublished: true }),
  ])
  return res.json(listEnvelope(records.map(publicRecord), page, limit, total))
}))

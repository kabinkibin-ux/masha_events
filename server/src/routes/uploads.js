import crypto from 'node:crypto'
import fs from 'node:fs/promises'
import path from 'node:path'
import express from 'express'
import multer from 'multer'
import mongoose from 'mongoose'
import { Content, Event, EventItem, Media, MenuItem, Service } from '../models/index.js'
import { asyncHandler, HttpError } from '../lib/errors.js'
import { writeAudit } from '../lib/audit.js'
import { requireAdmin, requireCsrf } from '../middleware/auth.js'
import { detectVideoType, receiveVideo } from './videoReviews.js'

const receiveImage = (req, res, next) => multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: req.app.locals.config.maxUploadBytes, files: 1, fields: 4, parts: 5 },
}).fields([{ name: 'image', maxCount: 1 }, { name: 'file', maxCount: 1 }])(req, res, next)
const signatures = [
  { ext: '.jpg', type: 'image/jpeg', matches: (b) => b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
  { ext: '.png', type: 'image/png', matches: (b) => b.length >= 8 && b.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])) },
  { ext: '.webp', type: 'image/webp', matches: (b) => b.length >= 12 && b.toString('ascii', 0, 4) === 'RIFF' && b.toString('ascii', 8, 12) === 'WEBP' },
  { ext: '.gif', type: 'image/gif', matches: (b) => b.length >= 6 && (b.toString('ascii', 0, 6) === 'GIF87a' || b.toString('ascii', 0, 6) === 'GIF89a') },
  { ext: '.avif', type: 'image/avif', matches: (b) => b.length >= 12 && b.toString('ascii', 4, 8) === 'ftyp' && ['avif', 'avis', 'mif1'].includes(b.toString('ascii', 8, 12).toLowerCase()) },
]

export function detectImageType(buffer, mimeType) {
  if (!Buffer.isBuffer(buffer)) return null
  const type = signatures.find(({ matches }) => matches(buffer))
  if (!type) return null
  if (!mimeType) return type
  const normalized = String(mimeType).toLowerCase().trim()
  const mimeMap = {
    'image/jpeg': ['image/jpeg', 'image/jpg', 'image/pjpeg', 'image/jfif', 'application/octet-stream', 'image/*'],
    'image/png': ['image/png', 'image/x-png', 'application/octet-stream', 'image/*'],
    'image/webp': ['image/webp', 'application/octet-stream', 'image/*'],
    'image/gif': ['image/gif', 'application/octet-stream', 'image/*'],
    'image/avif': ['image/avif', 'application/octet-stream', 'image/*'],
  }
  const allowed = mimeMap[type.type] || [type.type]
  return allowed.includes(normalized) ? type : null
}

const router = express.Router()
const galleryPlacements = new Set(['home-gallery', 'events-gallery'])

function mediaRecord(document) {
  const record = typeof document.toObject === 'function' ? document.toObject() : { ...document }
  record.id = String(record._id || record.id)
  delete record._id
  delete record.__v
  return record
}

function localImageFilename(record) {
  const allowed = '(?:jpg|jpeg|png|webp|gif|avif)'
  const urlFilename = new RegExp(`^/uploads/([0-9a-f-]{36}\\.${allowed})$`, 'i').exec(record.url || '')?.[1]
  const filename = String(record.filename || '')
  if (!urlFilename || filename !== urlFilename || path.basename(filename) !== filename) return null
  return filename
}

async function imageHasOtherReferences(record) {
  const references = await Promise.all([
    Media.exists({ _id: { $ne: record._id }, $or: [{ url: record.url }, { filename: record.filename }] }),
    MenuItem.exists({ image: record.url }),
    Service.exists({ image: record.url }),
    Event.exists({ $or: [{ image: record.url }, { coverImage: record.url }, { galleryImages: record.url }] }),
    EventItem.exists({ $or: [{ coverImage: record.url }, { galleryImages: record.url }, { 'videos.thumbnail': record.url }] }),
    Content.exists({ image: record.url }),
  ])
  return references.some(Boolean)
}

async function unlinkImageIfUnreferenced(req, record) {
  const filename = localImageFilename(record)
  if (!filename || await imageHasOtherReferences(record)) return
  try {
    await fs.unlink(path.join(req.app.locals.uploadDir, filename))
  } catch (error) {
    if (error.code !== 'ENOENT') throw error
  }
}

function logGalleryOperationIssue(req, message, error, id) {
  ;(req.app.locals.logger || console).error(message, {
    mediaId: String(id),
    error: error.message,
  })
}

function uploadFile(req) {
  return req.files?.image?.[0] || req.files?.file?.[0]
}

const storeImage = asyncHandler(async (req, res) => {
  const file = uploadFile(req)
  if (!file) throw new HttpError(400, 'Choose an image to upload', 'upload_missing')
  const type = detectImageType(file.buffer, file.mimetype)
  if (req.portfolioUpload && !['image/jpeg', 'image/png', 'image/webp'].includes(type?.type)) {
    throw new HttpError(415, 'Choose a valid JPEG, PNG or WebP photograph', 'unsupported_image')
  }
  if (!type) {
    throw new HttpError(415, 'Only valid JPEG, PNG, WebP, GIF, and AVIF images are accepted', 'unsupported_image')
  }
  const filename = `${crypto.randomUUID()}${type.ext}`
  const directory = req.portfolioUpload ? path.join(req.app.locals.uploadDir, '.portfolio') : req.app.locals.uploadDir
  const destination = path.join(directory, filename)
  await fs.mkdir(directory, { recursive: true })
  await fs.writeFile(destination, file.buffer, { flag: 'wx', mode: 0o640 })
  try {
    const filenameLabel = path.basename(file.originalname || 'Event image')
      .replace(/\.[^.]+$/, '')
      .replace(/[-_]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 180) || 'Event image'
    const description = typeof req.body.description === 'string'
      ? req.body.description.slice(0, 500)
      : filenameLabel
    const altText = typeof req.body.altText === 'string'
      ? req.body.altText.slice(0, 300)
      : filenameLabel
    const rawPlacement = req.galleryPlacement || (typeof req.body.galleryPlacement === 'string'
      ? req.body.galleryPlacement
      : typeof req.body.galleryPlacements === 'string'
        ? req.body.galleryPlacements
        : '')
    const placements = !req.portfolioUpload && rawPlacement && galleryPlacements.has(rawPlacement) ? [rawPlacement] : []
    const record = await Media.create({
      title: typeof req.body.title === 'string' ? req.body.title.slice(0, 180) : filenameLabel,
      description,
      alt: typeof req.body.alt === 'string' ? req.body.alt.slice(0, 300) : altText,
      altText,
      filename,
      url: req.portfolioUpload ? `/api/public/event-media/photo/${filename}` : `/uploads/${filename}`,
      mimeType: type.type,
      size: file.size,
      galleryPlacements: placements,
      isPublished: placements.length > 0,
      displayOrder: 0,
    })
    await writeAudit(req, 'upload', 'media', record._id, { filename, size: file.size })
    const savedRecord = typeof record.toObject === 'function' ? record.toObject() : { ...record }
    savedRecord.id = String(savedRecord._id || savedRecord.id)
    delete savedRecord._id
    delete savedRecord.__v
    return res.status(201).json({ data: savedRecord })
  } catch (error) {
    await fs.unlink(destination).catch(() => {})
    throw error
  }
})

router.get('/events-gallery', requireAdmin, asyncHandler(async (_req, res) => {
  const records = await Media.find({ galleryPlacements: 'events-gallery' })
    .sort({ displayOrder: 1, createdAt: -1 })
    .lean()
  return res.json({ data: records.map(mediaRecord) })
}))

router.put('/events-gallery/:id', requireAdmin, requireCsrf, acceptMultipart, asyncHandler(async (req, res) => {
  if (!req.is('multipart/form-data')) {
    throw new HttpError(400, 'Choose a replacement image', 'upload_missing')
  }
  if (!mongoose.isValidObjectId(req.params.id)) {
    throw new HttpError(400, 'Invalid media id', 'invalid_id')
  }
  const existing = await Media.findOne({
    _id: req.params.id,
    galleryPlacements: 'events-gallery',
  })
  if (!existing) throw new HttpError(404, 'Events Gallery image was not found', 'not_found')
  if ((existing.galleryPlacements || []).some((placement) => placement !== 'events-gallery')) {
    throw new HttpError(409, 'This image is also assigned to another gallery and cannot be replaced here', 'resource_in_use')
  }

  const file = uploadFile(req)
  if (!file) throw new HttpError(400, 'Choose a replacement image', 'upload_missing')
  const type = detectImageType(file.buffer, file.mimetype)
  if (!type) {
    throw new HttpError(415, 'Only valid JPEG, PNG, WebP, GIF, and AVIF images are accepted', 'unsupported_image')
  }

  const filename = `${crypto.randomUUID()}${type.ext}`
  const destination = path.join(req.app.locals.uploadDir, filename)
  await fs.mkdir(req.app.locals.uploadDir, { recursive: true })
  await fs.writeFile(destination, file.buffer, { flag: 'wx', mode: 0o640 })

  let updated
  try {
    updated = await Media.findOneAndUpdate(
      { _id: req.params.id, galleryPlacements: ['events-gallery'] },
      {
        $set: {
          filename,
          url: `/uploads/${filename}`,
          mimeType: type.type,
          size: file.size,
        },
      },
      { new: true, runValidators: true },
    )
  } catch (error) {
    await fs.unlink(destination).catch((cleanupError) => {
      if (cleanupError.code !== 'ENOENT') {
        logGalleryOperationIssue(req, 'Failed to remove a staged replacement image', cleanupError, req.params.id)
      }
    })
    throw error
  }
  if (!updated) {
    await fs.unlink(destination).catch((cleanupError) => {
      if (cleanupError.code !== 'ENOENT') {
        logGalleryOperationIssue(req, 'Failed to remove a staged replacement image', cleanupError, req.params.id)
      }
    })
    throw new HttpError(404, 'Events Gallery image was not found', 'not_found')
  }

  const warnings = []
  try {
    await writeAudit(req, 'update', 'media', req.params.id, {
      fields: ['url', 'filename', 'mimeType', 'size'],
      galleryPlacement: 'events-gallery',
    })
  } catch (error) {
    logGalleryOperationIssue(req, 'Failed to audit an Events Gallery image replacement', error, req.params.id)
    warnings.push('The image was replaced, but the audit log could not be written.')
  }
  try {
    await unlinkImageIfUnreferenced(req, existing)
  } catch (error) {
    logGalleryOperationIssue(req, 'Failed to clean up the replaced Events Gallery image', error, req.params.id)
    warnings.push('The previous image could not be removed from storage.')
  }
  return res.json({ data: { ...mediaRecord(updated), warnings } })
}))

router.delete('/events-gallery/:id', requireAdmin, requireCsrf, asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    throw new HttpError(400, 'Invalid media id', 'invalid_id')
  }
  const existing = await Media.findOne({
    _id: req.params.id,
    galleryPlacements: 'events-gallery',
  })
  if (!existing) throw new HttpError(404, 'Events Gallery image was not found', 'not_found')

  const otherPlacements = (existing.galleryPlacements || [])
    .filter((placement) => placement !== 'events-gallery')
  let deletedRecord
  if (otherPlacements.length) {
    const updated = await Media.findOneAndUpdate(
      { _id: req.params.id, galleryPlacements: 'events-gallery' },
      { $pull: { galleryPlacements: 'events-gallery' } },
      { new: true, runValidators: true },
    )
    if (!updated) throw new HttpError(404, 'Events Gallery image was not found', 'not_found')
  } else {
    deletedRecord = await Media.findOneAndDelete({
      _id: req.params.id,
      galleryPlacements: ['events-gallery'],
    })
    if (!deletedRecord) throw new HttpError(404, 'Events Gallery image was not found', 'not_found')
  }

  const warnings = []
  try {
    await writeAudit(req, 'delete', 'media', req.params.id, {
      galleryPlacement: 'events-gallery',
    })
  } catch (error) {
    logGalleryOperationIssue(req, 'Failed to audit an Events Gallery image deletion', error, req.params.id)
    warnings.push('The image was removed, but the audit log could not be written.')
  }
  if (deletedRecord) {
    try {
      await unlinkImageIfUnreferenced(req, deletedRecord)
    } catch (error) {
      logGalleryOperationIssue(req, 'Failed to clean up a deleted Events Gallery image', error, req.params.id)
      warnings.push('The image was removed, but its stored file could not be cleaned up.')
    }
  }
  return res.json({
    data: {
      id: String(req.params.id),
      deleted: true,
      recordRetained: !deletedRecord,
      warnings,
    },
  })
}))

function acceptMultipart(req, res, next) {
  if (!req.is('multipart/form-data')) return next()
  return receiveImage(req, res, next)
}

for (const route of ['/', '/upload']) {
  router.post(route, requireAdmin, requireCsrf, acceptMultipart, (req, res, next) => {
    if (!req.is('multipart/form-data')) return next()
    return storeImage(req, res, next)
  })
}

router.post('/events-gallery', requireAdmin, requireCsrf, acceptMultipart, (req, res, next) => {
  if (!req.is('multipart/form-data')) return next()
  req.galleryPlacement = 'events-gallery'
  return storeImage(req, res, next)
})

function requirePortfolioStorage(configKey) {
  return (req, _res, next) => {
    const config = req.app.locals.config
    if (config.production && !path.isAbsolute(config[configKey] || '')) {
      return next(new HttpError(503, 'Event uploads need a persistent media volume configured by your site administrator.', 'storage_unavailable'))
    }
    return next()
  }
}

router.post('/event-photo', requireAdmin, requireCsrf, requirePortfolioStorage('uploadDir'),
  acceptMultipart, (req, res, next) => {
    req.portfolioUpload = true
    return storeImage(req, res, next)
  })

router.post('/event-video', requireAdmin, requireCsrf, requirePortfolioStorage('videoUploadDir'),
  (req, _res, next) => {
    req.videoUploadDirectory = path.join(req.app.locals.videoUploadDir, '.portfolio')
    next()
  },
  receiveVideo, asyncHandler(async (req, res) => {
    const file = req.file
    if (!file) throw new HttpError(400, 'Choose an MP4 or WebM video', 'upload_missing')
    let destination
    let record
    try {
      const type = await detectVideoType(file.path, file.mimetype, file.originalname)
      if (!type) throw new HttpError(415, 'Choose a valid MP4 or WebM video', 'unsupported_video')
      const filename = `${crypto.randomUUID()}${type.ext}`
      destination = path.join(req.videoUploadDirectory, filename)
      await fs.rename(file.path, destination)
      record = await Media.create({
        title: path.basename(file.originalname, path.extname(file.originalname)).slice(0, 180),
        filename,
        mimeType: type.mimeType,
        url: `/api/public/event-media/video/${filename}`,
        size: file.size,
        isPublished: false,
      })
      await writeAudit(req, 'upload', 'media', record._id, { filename, size: file.size })
      return res.status(201).json({ data: mediaRecord(record) })
    } catch (error) {
      if (!record) await Promise.allSettled([file.path, destination].filter(Boolean).map((target) => fs.unlink(target)))
      throw error
    }
  }))

router.use((error, _req, _res, next) => {
  if (error instanceof multer.MulterError && error.code === 'LIMIT_FILE_SIZE') return next(new HttpError(413, 'Image exceeds the upload size limit', 'upload_too_large'))
  if (error instanceof multer.MulterError) return next(new HttpError(400, 'Invalid upload request', 'upload_invalid'))
  return next(error)
})

export default router

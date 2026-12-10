import test from 'node:test'
import assert from 'node:assert/strict'
import crypto from 'node:crypto'
import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import request from 'supertest'
import bcrypt from 'bcryptjs'
import { getConfig } from '../src/config/env.js'
import { createApp } from '../src/app.js'
import { validateEnquiry, validateReview, validateResourceInput } from '../src/lib/validation.js'
import {
  Admin,
  AuditLog,
  Category,
  MenuItem,
  Content,
  Setting,
  Review,
  Event,
  EventItem,
  Media,
  Service,
  PricingPlan,
  Enquiry,
  VideoTestimonial,
} from '../src/models/index.js'
import mongoose from 'mongoose'
import { detectImageType } from '../src/routes/uploads.js'
import { detectVideoType } from '../src/routes/videoReviews.js'

const config = getConfig({
  NODE_ENV: 'test',
  SESSION_SECRET: 'test-session-secret-that-is-long-enough',
  MONGODB_URI: '',
})
const app = createApp(config, { logger: { error() {}, info() {} } })

test('configuration requires strong session secrets and secure cross-site cookies', () => {
  assert.throws(() => getConfig({ NODE_ENV: 'test' }), /SESSION_SECRET/)
  const development = getConfig({
    NODE_ENV: 'development',
    SESSION_SECRET: 'a'.repeat(32),
  })
  assert.equal(development.sessionTtlMs, 2592000000)
  assert.throws(() => getConfig({
    NODE_ENV: 'production',
    SESSION_SECRET: 'short',
    COOKIE_SECURE: 'true',
  }), /SESSION_SECRET/)
  const production = getConfig({
    NODE_ENV: 'production',
    SESSION_SECRET: 'a'.repeat(32),
    COOKIE_SAME_SITE: 'none',
    COOKIE_SECURE: 'false',
    VIDEO_UPLOAD_DIR: path.resolve('persistent-video-storage'),
  })
  assert.equal(production.cookieSecure, true)
  assert.throws(() => getConfig({
    NODE_ENV: 'production',
    SESSION_SECRET: 'a'.repeat(32),
  }), /VIDEO_UPLOAD_DIR/)
  assert.throws(() => getConfig({
    NODE_ENV: 'test',
    SESSION_SECRET: 'a'.repeat(32),
    COOKIE_SAME_SITE: 'none',
    COOKIE_SECURE: 'false',
  }), /COOKIE_SECURE/)
})

test('booking validation accepts bounded data and rejects invalid phone, date, and guest count', () => {
  const enquiry = validateEnquiry({
    name: 'Test Customer',
    phone: '+12345678901',
    email: 'person@example.test',
    eventType: 'Wedding',
    eventDate: '2035-08-20',
    guestCount: '80',
  })
  assert.equal(enquiry.guestCount, 80)
  assert.equal(enquiry.source, 'website')
  assert.throws(() => validateEnquiry({
    name: 'T',
    phone: '123x',
    eventType: 'Wedding',
    eventDate: '2000-01-01',
    guestCount: 0,
  }), (error) => error.code === 'validation_error' &&
    Boolean(error.details.phone) && Boolean(error.details.eventDate) && Boolean(error.details.guestCount))
})

test('public review validation accepts only valid review content and ignores caller status', () => {
  const review = validateReview({
    name: 'Test Reviewer',
    eventType: 'Wedding',
    rating: 5,
    review: 'A wonderful catering experience.',
    status: 'approved',
    privateNote: 'must not be accepted',
  })
  assert.equal(Object.hasOwn(review, 'status'), false)
  assert.equal(Object.hasOwn(review, 'privateNote'), false)
  assert.throws(() => validateReview({
    name: 'Test Reviewer',
    eventType: 'Wedding',
    rating: 6,
    review: 'Too short',
  }), (error) => error.code === 'validation_error')
})

test('admin input validation rejects unsupported fields and invalid slugs', () => {
  assert.throws(() => validateResourceInput('Category', { name: 'Food', slug: 'Bad Slug' }), /Slug/)
  const reviewResult = validateResourceInput('Review', { name: 'Review', status: 'approved', isPublished: true })
  assert.equal(reviewResult.isPublished, undefined, 'unsupported fields should be silently dropped')
  assert.throws(() => validateResourceInput('Content', { key: 'Upper.Key', title: 'Title', value: 'text' }), /Key/)
  assert.deepEqual(validateResourceInput('Content', {
    key: 'about.story.paragraphs',
    title: 'Our Story',
    value: 'One\n\nTwo',
    image: '',
    altText: '',
    isPublished: true,
  }), {
    key: 'about.story.paragraphs',
    title: 'Our Story',
    value: 'One\n\nTwo',
    image: '',
    altText: '',
    isPublished: true,
  })
})

test('individual events validate required fields, slug, optional date, and category reference', async () => {
  const categoryId = new mongoose.Types.ObjectId()
  const input = validateResourceInput('EventItem', {
    title: 'Outdoor Wedding Reception',
    slug: 'outdoor-wedding-reception',
    categoryId: String(categoryId),
    coverImage: '/uploads/reception.webp',
    galleryImages: ['/uploads/reception-1.webp'],
    eventDate: '',
    displayOrder: 2,
    isPublished: true,
  })
  assert.equal(input.categoryId, String(categoryId))
  assert.equal(input.eventDate, null)
  await new EventItem(input).validate()
  assert.throws(() => validateResourceInput('EventItem', {
    ...input,
    slug: 'Bad Slug',
  }), (error) => error.code === 'validation_error' && Boolean(error.details.slug))
  assert.throws(() => validateResourceInput('EventItem', {
    ...input,
    eventDate: 'not-a-date',
  }), (error) => error.code === 'validation_error' && Boolean(error.details.eventDate))
  await assert.rejects(new EventItem({
    title: 'Missing category',
    slug: 'missing-category',
    coverImage: '/uploads/reception.webp',
  }).validate(), /categoryId/)
})

test('public content accepts optional image metadata and defaults to no photo', async () => {
  const record = new Content({
    key: 'about.founder.heading',
    title: 'The Vision Behind Masha',
    value: 'The Vision\nBehind Masha.',
    isPublished: true,
  })
  await record.validate()
  assert.equal(record.image, '')
  assert.equal(record.altText, '')
  record.image = '/uploads/approved-founder.webp'
  record.altText = 'Approved founder portrait'
  await record.validate()
  assert.equal(record.altText, 'Approved founder portrait')
})

test('admin passwords are bcrypt hashed and verifiable', async () => {
  const hash = await bcrypt.hash('long-password-for-test', 4)
  assert.notEqual(hash, 'long-password-for-test')
  assert.equal(await bcrypt.compare('long-password-for-test', hash), true)
  assert.equal(await bcrypt.compare('wrong-password', hash), false)
})

test('image upload allowlist requires valid supported signatures and matching MIME types', () => {
  const png = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10, 0])
  assert.equal(detectImageType(png, 'image/png').ext, '.png')
  assert.equal(detectImageType(png, 'image/jpeg'), null)
  assert.equal(detectImageType(Buffer.from('<svg></svg>'), 'image/svg+xml'), null)
  assert.equal(detectImageType(Buffer.from([0xff, 0xd8]), 'image/jpeg'), null)
})

test('video upload allowlist checks MP4 and WebM signatures against file type and extension', async () => {
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'masha-video-signature-'))
  const mp4Path = path.join(directory, 'valid.mp4')
  const webmPath = path.join(directory, 'valid.webm')
  const invalidPath = path.join(directory, 'invalid.mp4')
  const mp4 = Buffer.alloc(24)
  mp4.writeUInt32BE(mp4.length, 0)
  mp4.write('ftyp', 4)
  mp4.write('isom', 8)
  await Promise.all([
    fs.writeFile(mp4Path, mp4),
    fs.writeFile(webmPath, Buffer.concat([Buffer.from([0x1a, 0x45, 0xdf, 0xa3]), Buffer.from('webm')])),
    fs.writeFile(invalidPath, Buffer.from('<script>')),
  ])
  try {
    assert.deepEqual(await detectVideoType(mp4Path, 'video/mp4', 'valid.mp4'), {
      ext: '.mp4',
      mimeType: 'video/mp4',
    })
    assert.deepEqual(await detectVideoType(webmPath, 'video/webm', 'valid.webm'), {
      ext: '.webm',
      mimeType: 'video/webm',
    })
    assert.equal(await detectVideoType(mp4Path, 'video/webm', 'valid.mp4'), null)
    assert.equal(await detectVideoType(mp4Path, 'video/mp4', 'valid.webm'), null)
    assert.equal(await detectVideoType(invalidPath, 'video/mp4', 'invalid.mp4'), null)
  } finally {
    await fs.rm(directory, { recursive: true, force: true })
  }
})

test('video testimonial uploads require an authenticated CSRF session and delete only the selected video', async () => {
  const originals = [
    [Admin, 'findOne', Admin.findOne],
    [Admin, 'findById', Admin.findById],
    [AuditLog, 'create', AuditLog.create],
    [VideoTestimonial, 'create', VideoTestimonial.create],
    [VideoTestimonial, 'find', VideoTestimonial.find],
    [VideoTestimonial, 'countDocuments', VideoTestimonial.countDocuments],
    [VideoTestimonial, 'findById', VideoTestimonial.findById],
    [VideoTestimonial, 'findByIdAndDelete', VideoTestimonial.findByIdAndDelete],
  ]
  const adminId = new mongoose.Types.ObjectId()
  const recordId = new mongoose.Types.ObjectId()
  const webmRecordId = new mongoose.Types.ObjectId()
  const otherRecordId = new mongoose.Types.ObjectId()
  const hash = await bcrypt.hash('correct-horse-battery-staple', 4)
  const videoDir = await fs.mkdtemp(path.join(os.tmpdir(), 'masha-video-review-'))
  const videoApp = createApp({ ...config, videoUploadDir: videoDir }, { logger: { error() {}, info() {} } })
  const previousVideoLimit = videoApp.locals.config.maxVideoUploadBytes
  const records = [{
    _id: otherRecordId,
    customerName: '',
    eventType: 'Wedding Events',
    videoUrl: `/video-uploads/${crypto.randomUUID()}.webm`,
    storageKey: `${crypto.randomUUID()}.webm`,
    posterUrl: '',
    mimeType: 'video/webm',
    size: 12,
    duration: null,
    isPublished: true,
    createdAt: new Date(),
  }, {
    _id: new mongoose.Types.ObjectId(),
    customerName: 'Hidden video',
    eventType: '',
    videoUrl: `/video-uploads/${crypto.randomUUID()}.mp4`,
    storageKey: `${crypto.randomUUID()}.mp4`,
    posterUrl: '',
    mimeType: 'video/mp4',
    size: 12,
    duration: null,
    isPublished: false,
    createdAt: new Date(),
  }]

  Admin.findOne = () => ({ select: async () => ({
    _id: adminId,
    email: 'admin@example.test',
    role: 'admin',
    passwordHash: hash,
  }) })
  Admin.findById = () => ({
    select: () => ({ lean: async () => ({ _id: adminId, email: 'admin@example.test', role: 'admin' }) }),
  })
  AuditLog.create = async () => ({})
  VideoTestimonial.create = async (input) => {
    const id = input.mimeType === 'video/mp4' ? recordId : webmRecordId
    const record = { ...input, _id: id, createdAt: new Date() }
    records.push(record)
    return record
  }
  VideoTestimonial.find = (filter = {}) => {
    let result = records.filter((record) => !filter.isPublished || record.isPublished)
    return {
      sort() {
        return this
      },
      skip(value) {
        result = result.slice(value)
        return this
      },
      limit(value) {
        result = result.slice(0, value)
        return this
      },
      lean: async () => result,
    }
  }
  VideoTestimonial.countDocuments = async (filter = {}) => (
    records.filter((record) => !filter.isPublished || record.isPublished).length
  )
  VideoTestimonial.findById = async (id) => records.find((record) => String(record._id) === String(id)) || null
  VideoTestimonial.findByIdAndDelete = async (id) => {
    const index = records.findIndex((record) => String(record._id) === String(id))
    if (index < 0) return null
    return records.splice(index, 1)[0]
  }
  try {
    const client = request.agent(videoApp)
    const initialCsrf = await client.get('/api/auth/csrf').expect(200)
    const mp4 = Buffer.alloc(24)
    mp4.writeUInt32BE(mp4.length, 0)
    mp4.write('ftyp', 4)
    mp4.write('isom', 8)

    await client.post('/api/admin/video-reviews')
      .set('x-csrf-token', initialCsrf.body.data.token)
      .attach('file', mp4, { filename: 'unauthenticated.mp4', contentType: 'video/mp4' })
      .expect(401)
    await client.get('/api/admin/video-reviews').expect(401)
    await client.delete(`/api/admin/video-reviews/${recordId}`)
      .set('x-csrf-token', initialCsrf.body.data.token)
      .expect(401)
    await client.post('/api/auth/login')
      .set('x-csrf-token', initialCsrf.body.data.token)
      .send({ email: 'admin@example.test', password: 'correct-horse-battery-staple' })
      .expect(200)
    const csrf = await client.get('/api/auth/csrf').expect(200)
    await client.delete('/api/admin/video-reviews/not-an-id')
      .set('x-csrf-token', 'invalid')
      .expect(403)

    await client.post('/api/admin/video-reviews')
      .set('x-csrf-token', csrf.body.data.token)
      .attach('file', Buffer.from('<script>'), { filename: 'invalid.mp4', contentType: 'video/mp4' })
      .expect(415)
    videoApp.locals.config.maxVideoUploadBytes = 8
    await client.post('/api/admin/video-reviews')
      .set('x-csrf-token', csrf.body.data.token)
      .attach('file', mp4, { filename: 'oversized.mp4', contentType: 'video/mp4' })
      .expect(413)
    videoApp.locals.config.maxVideoUploadBytes = previousVideoLimit

    const uploaded = await client.post('/api/admin/video-reviews')
      .set('x-csrf-token', csrf.body.data.token)
      .field('customerName', 'Test Customer')
      .field('eventType', 'Wedding Events')
      .field('duration', '42.5')
      .attach('file', mp4, { filename: 'customer-video.mp4', contentType: 'video/mp4' })
      .expect(201)
    assert.equal(uploaded.body.data.isPublished, true)
    assert.equal(uploaded.body.data.customerName, 'Test Customer')
    assert.equal(uploaded.body.data.duration, 42.5)
    assert.equal('storageKey' in uploaded.body.data, false)
    const webm = Buffer.concat([Buffer.from([0x1a, 0x45, 0xdf, 0xa3]), Buffer.from('webm')])
    const uploadedWebm = await client.post('/api/admin/video-reviews')
      .set('x-csrf-token', csrf.body.data.token)
      .attach('file', webm, { filename: 'customer-video.webm', contentType: 'video/webm' })
      .expect(201)
    assert.equal(uploadedWebm.body.data.mimeType, 'video/webm')
    assert.equal(uploadedWebm.body.data.isPublished, true)
    assert.equal(records.length, 4)

    await fs.access(path.join(videoDir, uploaded.body.data.videoUrl.split('/').pop()))
    const videoResponse = await client.get(uploaded.body.data.videoUrl).expect(200)
    assert.equal(videoResponse.headers['content-type'], 'video/mp4')
    await client.get(uploadedWebm.body.data.videoUrl).expect(200)

    const publicResponse = await client.get('/api/public/video-reviews').expect(200)
    assert.equal(publicResponse.body.data.length, 3)
    assert.equal(publicResponse.body.data.some((record) => record.id === String(recordId)), true)
    assert.equal('storageKey' in publicResponse.body.data[0], false)
    const adminList = await client.get('/api/admin/video-reviews').expect(200)
    assert.equal(adminList.body.data.items.length, 4)

    await client.delete(`/api/admin/video-reviews/${recordId}`)
      .set('x-csrf-token', csrf.body.data.token)
      .expect(200)
    assert.equal(records.length, 3)
    assert.equal(records[0]._id, otherRecordId)
    await client.get(uploaded.body.data.videoUrl).expect(404)
    await client.get(uploadedWebm.body.data.videoUrl).expect(200)
    const afterDelete = await client.get('/api/public/video-reviews').expect(200)
    assert.deepEqual(
      new Set(afterDelete.body.data.map((record) => record.id)),
      new Set([String(otherRecordId), String(webmRecordId)]),
    )
  } finally {
    videoApp.locals.config.maxVideoUploadBytes = previousVideoLimit
    for (const [Model, key, original] of originals) Model[key] = original
    await fs.rm(videoDir, { recursive: true, force: true })
  }
})

test('Gallery & Media page uploads publish only to the Events Gallery', async () => {
  const originals = [
    [Admin, 'findOne', Admin.findOne],
    [Admin, 'findById', Admin.findById],
    [AuditLog, 'create', AuditLog.create],
    [Media, 'create', Media.create],
    [Media, 'find', Media.find],
  ]
  const adminId = new mongoose.Types.ObjectId()
  const mediaId = new mongoose.Types.ObjectId()
  const hash = await bcrypt.hash('correct-horse-battery-staple', 4)
  const uploadDir = await fs.mkdtemp(path.join(os.tmpdir(), 'masha-gallery-upload-'))
  const previousUploadDir = app.locals.uploadDir
  const previousMaxUploadBytes = app.locals.config.maxUploadBytes
  let uploadedRecord

  Admin.findOne = () => ({ select: async () => ({
    _id: adminId,
    email: 'admin@example.test',
    role: 'admin',
    passwordHash: hash,
  }) })
  Admin.findById = () => ({
    select: () => ({ lean: async () => ({ _id: adminId, email: 'admin@example.test', role: 'admin' }) }),
  })
  AuditLog.create = async () => ({})
  Media.create = async (input) => {
    uploadedRecord = { ...input, _id: mediaId }
    return uploadedRecord
  }
  Media.find = (filter) => ({
    sort: () => ({
      lean: async () => filter.isPublished && uploadedRecord.galleryPlacements.includes(filter.galleryPlacements)
        ? [uploadedRecord]
        : [],
    }),
  })
  app.locals.uploadDir = uploadDir

  try {
    const client = request.agent(app)
    const initialCsrf = await client.get('/api/auth/csrf').expect(200)
    await client.post('/api/admin/media/upload/events-gallery')
      .set('x-csrf-token', initialCsrf.body.data.token)
      .attach('file', Buffer.from([137, 80, 78, 71, 13, 10, 26, 10, 0]), {
        filename: 'unauthenticated.png',
        contentType: 'image/png',
      })
      .expect(401)
    await client.post('/api/auth/login')
      .set('x-csrf-token', initialCsrf.body.data.token)
      .send({ email: 'admin@example.test', password: 'correct-horse-battery-staple' })
      .expect(200)

    const csrf = await client.get('/api/auth/csrf').expect(200)
    await client.post('/api/admin/media/upload/events-gallery')
      .set('x-csrf-token', csrf.body.data.token)
      .attach('file', Buffer.from('<svg></svg>'), {
        filename: 'unsupported.svg',
        contentType: 'image/svg+xml',
      })
      .expect(415)
    app.locals.config.maxUploadBytes = 8
    await client.post('/api/admin/media/upload/events-gallery')
      .set('x-csrf-token', csrf.body.data.token)
      .attach('file', Buffer.from([137, 80, 78, 71, 13, 10, 26, 10, 0]), {
        filename: 'oversized.png',
        contentType: 'image/png',
      })
      .expect(413)
    app.locals.config.maxUploadBytes = previousMaxUploadBytes

    const upload = await client.post('/api/admin/media/upload/events-gallery')
      .set('x-csrf-token', csrf.body.data.token)
      .attach('file', Buffer.from([137, 80, 78, 71, 13, 10, 26, 10, 0]), {
        filename: 'event-gallery.png',
        contentType: 'image/png',
      })
      .expect(201)

    assert.equal(uploadedRecord.isPublished, true)
    assert.deepEqual(uploadedRecord.galleryPlacements, ['events-gallery'])
    assert.equal(uploadedRecord.displayOrder, 0)
    assert.equal(uploadedRecord.altText, 'event gallery')
    assert.equal(upload.body.data.isPublished, true)
    assert.deepEqual(upload.body.data.galleryPlacements, ['events-gallery'])
    assert.equal(upload.body.data.displayOrder, 0)
    const gallery = await client.get('/api/public/gallery?placement=events-gallery').expect(200)
    assert.equal(gallery.body.data[0].url, upload.body.data.url)
    assert.equal(gallery.body.data[0].isPublished, true)
    const homepage = await client.get('/api/public/gallery?placement=home-gallery').expect(200)
    assert.deepEqual(homepage.body.data, [])

    await client.post('/api/admin/media')
      .set('x-csrf-token', csrf.body.data.token)
      .attach('file', Buffer.from([137, 80, 78, 71, 13, 10, 26, 10, 0]), {
        filename: 'menu-item.png',
        contentType: 'image/png',
      })
      .expect(201)
    assert.deepEqual(uploadedRecord.galleryPlacements, [])
    assert.equal(uploadedRecord.isPublished, false)
  } finally {
    app.locals.uploadDir = previousUploadDir
    app.locals.config.maxUploadBytes = previousMaxUploadBytes
    for (const [Model, key, original] of originals) Model[key] = original
    await fs.rm(uploadDir, { recursive: true, force: true })
  }
})

test('Events Gallery images can be replaced and deleted without affecting shared media', async () => {
  const originals = [
    [Admin, 'findOne', Admin.findOne],
    [Admin, 'findById', Admin.findById],
    [AuditLog, 'create', AuditLog.create],
    [Media, 'find', Media.find],
    [Media, 'findOne', Media.findOne],
    [Media, 'findOneAndUpdate', Media.findOneAndUpdate],
    [Media, 'findOneAndDelete', Media.findOneAndDelete],
    [Media, 'exists', Media.exists],
    [MenuItem, 'exists', MenuItem.exists],
    [Service, 'exists', Service.exists],
    [Event, 'exists', Event.exists],
    [EventItem, 'exists', EventItem.exists],
    [Content, 'exists', Content.exists],
  ]
  const adminId = new mongoose.Types.ObjectId()
  const mediaId = new mongoose.Types.ObjectId()
  const sharedMediaId = new mongoose.Types.ObjectId()
  const hash = await bcrypt.hash('correct-horse-battery-staple', 4)
  const uploadDir = await fs.mkdtemp(path.join(os.tmpdir(), 'masha-gallery-crud-'))
  const previousUploadDir = app.locals.uploadDir
  const oldFilename = `${crypto.randomUUID()}.png`
  let uploadedRecord = {
    _id: mediaId,
    title: 'Event image',
    filename: oldFilename,
    url: `/uploads/${oldFilename}`,
    mimeType: 'image/png',
    size: 9,
    galleryPlacements: ['events-gallery'],
    isPublished: true,
  }
  let sharedImageReference = true

  Admin.findOne = () => ({ select: async () => ({
    _id: adminId,
    email: 'admin@example.test',
    role: 'admin',
    passwordHash: hash,
  }) })
  Admin.findById = () => ({
    select: () => ({ lean: async () => ({ _id: adminId, email: 'admin@example.test', role: 'admin' }) }),
  })
  AuditLog.create = async () => ({})
  Media.find = (filter) => ({
    sort: () => ({
      lean: async () => uploadedRecord && uploadedRecord.galleryPlacements.includes(filter.galleryPlacements)
        ? [{ ...uploadedRecord }]
        : [],
    }),
  })
  Media.findOne = async (filter) => (
    uploadedRecord &&
    String(uploadedRecord._id) === String(filter._id) &&
    uploadedRecord.galleryPlacements.includes(filter.galleryPlacements)
      ? { ...uploadedRecord, galleryPlacements: [...uploadedRecord.galleryPlacements] }
      : null
  )
  Media.findOneAndUpdate = async (filter, update) => {
    if (!uploadedRecord || String(uploadedRecord._id) !== String(filter._id)) return null
    if (Array.isArray(filter.galleryPlacements) &&
        JSON.stringify(uploadedRecord.galleryPlacements) !== JSON.stringify(filter.galleryPlacements)) return null
    if (typeof filter.galleryPlacements === 'string' &&
        !uploadedRecord.galleryPlacements.includes(filter.galleryPlacements)) return null
    if (update.$set) Object.assign(uploadedRecord, update.$set)
    if (update.$pull) {
      uploadedRecord.galleryPlacements = uploadedRecord.galleryPlacements
        .filter((placement) => placement !== update.$pull.galleryPlacements)
    }
    return { ...uploadedRecord, galleryPlacements: [...uploadedRecord.galleryPlacements] }
  }
  Media.findOneAndDelete = async (filter) => {
    if (!uploadedRecord ||
        String(uploadedRecord._id) !== String(filter._id) ||
        JSON.stringify(uploadedRecord.galleryPlacements) !== JSON.stringify(filter.galleryPlacements)) return null
    const deleted = uploadedRecord
    uploadedRecord = null
    return deleted
  }
  Media.exists = async () => false
  MenuItem.exists = async () => sharedImageReference
  Service.exists = async () => false
  Event.exists = async () => false
  EventItem.exists = async () => false
  Content.exists = async () => false
  app.locals.uploadDir = uploadDir

  try {
    await fs.writeFile(path.join(uploadDir, oldFilename), Buffer.from('original image'))
    const client = request.agent(app)
    const initialCsrf = await client.get('/api/auth/csrf').expect(200)
    await client.put(`/api/admin/media/events-gallery/${mediaId}`)
      .set('x-csrf-token', initialCsrf.body.data.token)
      .attach('file', Buffer.from([137, 80, 78, 71, 13, 10, 26, 10, 0]), {
        filename: 'unauthenticated.png',
        contentType: 'image/png',
      })
      .expect(401)
    await client.delete(`/api/admin/media/events-gallery/${mediaId}`)
      .set('x-csrf-token', initialCsrf.body.data.token)
      .expect(401)

    await client.post('/api/auth/login')
      .set('x-csrf-token', initialCsrf.body.data.token)
      .send({ email: 'admin@example.test', password: 'correct-horse-battery-staple' })
      .expect(200)
    await client.put(`/api/admin/media/events-gallery/${mediaId}`)
      .attach('file', Buffer.from([137, 80, 78, 71, 13, 10, 26, 10, 0]), {
        filename: 'missing-csrf.png',
        contentType: 'image/png',
      })
      .expect(403)
    await client.delete(`/api/admin/media/events-gallery/${mediaId}`).expect(403)
    const csrf = await client.get('/api/auth/csrf').expect(200)
    const gallery = await client.get('/api/admin/media/events-gallery').expect(200)
    assert.equal(gallery.body.data.length, 1)
    assert.equal(gallery.body.data[0].id, String(mediaId))

    await client.put(`/api/admin/media/events-gallery/${mediaId}`)
      .set('x-csrf-token', csrf.body.data.token)
      .attach('file', Buffer.from('<svg></svg>'), {
        filename: 'unsupported.svg',
        contentType: 'image/svg+xml',
      })
      .expect(415)
    assert.equal(uploadedRecord.url, `/uploads/${oldFilename}`)

    const replacement = await client.put(`/api/admin/media/events-gallery/${mediaId}`)
      .set('x-csrf-token', csrf.body.data.token)
      .attach('file', Buffer.from([137, 80, 78, 71, 13, 10, 26, 10, 0]), {
        filename: 'replacement.png',
        contentType: 'image/png',
      })
      .expect(200)
    assert.equal(replacement.body.data.id, String(mediaId))
    assert.deepEqual(uploadedRecord.galleryPlacements, ['events-gallery'])
    assert.notEqual(uploadedRecord.filename, oldFilename)
    assert.ok(await fs.readFile(path.join(uploadDir, oldFilename)))
    const replacementFilename = uploadedRecord.filename
    assert.ok(await fs.readFile(path.join(uploadDir, replacementFilename)))

    sharedImageReference = false
    const deletion = await client.delete(`/api/admin/media/events-gallery/${mediaId}`)
      .set('x-csrf-token', csrf.body.data.token)
      .expect(200)
    assert.equal(deletion.body.data.deleted, true)
    assert.equal(deletion.body.data.recordRetained, false)
    assert.equal(uploadedRecord, null)
    await assert.rejects(fs.access(path.join(uploadDir, replacementFilename)), { code: 'ENOENT' })

    const sharedFilename = `${crypto.randomUUID()}.png`
    await fs.writeFile(path.join(uploadDir, sharedFilename), Buffer.from('shared image'))
    uploadedRecord = {
      _id: sharedMediaId,
      filename: sharedFilename,
      url: `/uploads/${sharedFilename}`,
      mimeType: 'image/png',
      size: 12,
      galleryPlacements: ['home-gallery', 'events-gallery'],
      isPublished: true,
    }
    const sharedDeletion = await client.delete(`/api/admin/media/events-gallery/${sharedMediaId}`)
      .set('x-csrf-token', csrf.body.data.token)
      .expect(200)
    assert.equal(sharedDeletion.body.data.recordRetained, true)
    assert.deepEqual(uploadedRecord.galleryPlacements, ['home-gallery'])
    assert.ok(await fs.readFile(path.join(uploadDir, sharedFilename)))
  } finally {
    app.locals.uploadDir = previousUploadDir
    for (const [Model, key, original] of originals) Model[key] = original
    await fs.rm(uploadDir, { recursive: true, force: true })
  }
})

test('health is available without MongoDB and readiness clearly reports its failure', async () => {
  const health = await request(app).get('/api/health').expect(200)
  assert.deepEqual(health.body, { data: { status: 'ok' } })
  const ready = await request(app).get('/api/ready').expect(503)
  assert.equal(ready.body.error.code, 'database_unavailable')
  assert.equal(ready.body.error.details.database, 'disconnected')
})

test('CSRF sessions fall back to memory in development and fail closed in production without MongoDB', async () => {
  const unavailableMongoUri = 'mongodb://127.0.0.1:27018/masha_catering'
  const developmentApp = createApp({ ...config, mongoUri: unavailableMongoUri }, {
    logger: { error() {}, info() {} },
  })
  const tokenResponse = await request.agent(developmentApp).get('/api/auth/csrf').expect(200)
  assert.equal(tokenResponse.body.data.token.length, 64)

  const productionConfig = getConfig({
    NODE_ENV: 'production',
    SESSION_SECRET: 'test-session-secret-that-is-long-enough',
    MONGODB_URI: unavailableMongoUri,
    VIDEO_UPLOAD_DIR: path.resolve(os.tmpdir(), 'masha-production-videos'),
  })
  const productionApp = createApp(productionConfig, { logger: { error() {}, info() {} } })
  const unavailable = await request(productionApp).get('/api/auth/csrf').expect(503)
  assert.equal(unavailable.body.error.code, 'database_unavailable')
})

test('missing uploaded images return a not-found response without MongoDB', async () => {
  const response = await request(app).get(`/uploads/${crypto.randomUUID()}.webp`).expect(404)
  assert.equal(response.body.error.code, 'not_found')
})

test('auth requires a CSRF token before attempting login and provides no-store token responses', async () => {
  const client = request.agent(app)
  const tokenResponse = await client.get('/api/auth/csrf').expect(200)
  const token = tokenResponse.body.data.token
  assert.equal(token.length, 64)
  assert.equal(tokenResponse.headers['cache-control'], 'no-store')
  const denied = await client.post('/api/auth/login').send({ username: 'admin', password: 'bad-password' }).expect(403)
  assert.equal(denied.body.error.code, 'csrf_invalid')
  const disconnected = await client.post('/api/auth/login')
    .set('x-csrf-token', token)
    .send({ username: 'admin', password: 'bad-password' })
    .expect(503)
  assert.equal(disconnected.body.error.code, 'database_unavailable')
})

test('successful login regenerates the session id and authenticates a role-bearing admin', async () => {
  const originalFindOne = Admin.findOne
  const originalFindById = Admin.findById
  const originalSettingFind = Setting.find
  const hash = await bcrypt.hash('correct-horse-battery-staple', 4)
  const adminId = new mongoose.Types.ObjectId()
  Admin.findOne = () => ({ select: async () => ({
    _id: adminId,
    email: 'admin@example.test',
    role: 'admin',
    passwordHash: hash,
  }) })
  Admin.findById = () => ({
    select: () => ({ lean: async () => ({ _id: adminId, email: 'admin@example.test', role: 'admin' }) }),
  })
  Setting.find = () => ({
    select: () => ({ lean: async () => [
      { key: 'business.phone', value: '+15555550123' },
      { key: 'business.socialLinks', value: { instagram: 'https://example.test/masha' } },
      { key: 'smtp.password', value: 'must-not-be-returned' },
    ] }),
  })
  try {
    const client = request.agent(app)
    const csrf = await client.get('/api/auth/csrf').expect(200)
    const originalCookie = csrf.headers['set-cookie']?.[0]
    const login = await client.post('/api/auth/login')
      .set('x-csrf-token', csrf.body.data.token)
      .send({ email: 'admin@example.test', password: 'correct-horse-battery-staple' })
      .expect(200)
    const rotatedCookie = login.headers['set-cookie']?.[0]
    assert.ok(originalCookie && rotatedCookie)
    assert.notEqual(originalCookie.split(';')[0], rotatedCookie.split(';')[0])
    assert.deepEqual(login.body.data.admin, {
      id: String(adminId),
      email: 'admin@example.test',
      name: 'admin',
      role: 'admin',
    })
    const me = await client.get('/api/auth/me').expect(200)
    assert.deepEqual(me.body.data.admin, {
      id: String(adminId),
      email: 'admin@example.test',
      name: 'admin',
      role: 'admin',
    })
    const settings = await client.get('/api/admin/settings').expect(200)
    assert.deepEqual(settings.body.data, {
      business: {
        phone: '+15555550123',
        socialLinks: { instagram: 'https://example.test/masha' },
      },
      notifications: { emailConfigured: false },
    })
  } finally {
    Admin.findOne = originalFindOne
    Admin.findById = originalFindById
    Setting.find = originalSettingFind
  }
})

test('event category edits persist and only published categories appear publicly', async () => {
  const originals = [
    [Admin, 'findOne', Admin.findOne],
    [Admin, 'findById', Admin.findById],
    [AuditLog, 'create', AuditLog.create],
    [Event, 'find', Event.find],
    [Event, 'create', Event.create],
    [Event, 'exists', Event.exists],
    [Event, 'findByIdAndUpdate', Event.findByIdAndUpdate],
  ]
  const adminId = new mongoose.Types.ObjectId()
  const categoryId = new mongoose.Types.ObjectId()
  const createdCategoryId = new mongoose.Types.ObjectId()
  const hash = await bcrypt.hash('correct-horse-battery-staple', 4)
  let category = {
    _id: categoryId,
    title: 'Weddings',
    name: 'Weddings',
    slug: 'weddings',
    shortDescription: 'Original short description',
    description: 'Original description',
    coverImage: '/uploads/weddings.webp',
    isPublished: true,
    displayOrder: 0,
  }
  Event.create = async (input) => ({ _id: createdCategoryId, ...input })
  Admin.findOne = () => ({ select: async () => ({
    _id: adminId,
    email: 'admin@example.test',
    role: 'admin',
    passwordHash: hash,
  }) })
  Admin.findById = () => ({
    select: () => ({ lean: async () => ({ _id: adminId, email: 'admin@example.test', role: 'admin' }) }),
  })
  AuditLog.create = async () => ({})
  Event.exists = async () => false
  Event.findByIdAndUpdate = async (_id, update) => {
    category = { ...category, ...update.$set }
    return category
  }
  Event.find = (filter) => {
    assert.deepEqual(filter, { isPublished: true })
    return { sort: () => ({ lean: async () => category.isPublished ? [{ ...category }] : [] }) }
  }

  try {
    const client = request.agent(app)
    const initialCsrf = await client.get('/api/auth/csrf').expect(200)
    await client.post('/api/auth/login')
      .set('x-csrf-token', initialCsrf.body.data.token)
      .send({ email: 'admin@example.test', password: 'correct-horse-battery-staple' })
      .expect(200)
    const csrf = await client.get('/api/auth/csrf').expect(200)

    const createdCategory = await client.post('/api/admin/events')
      .set('x-csrf-token', csrf.body.data.token)
      .send({
        title: 'Destination Celebrations',
        shortDescription: 'Thoughtful events in remarkable locations.',
        coverImage: '/uploads/destination.webp',
      })
      .expect(201)
    assert.equal(createdCategory.body.data.slug, 'destination-celebrations')
    assert.equal(createdCategory.body.data.name, 'Destination Celebrations')
    assert.equal(createdCategory.body.data.image, '/uploads/destination.webp')
    assert.equal(createdCategory.body.data.isPublished, true)

    const update = await client.patch(`/api/admin/events/${categoryId}`)
      .set('x-csrf-token', csrf.body.data.token)
      .send({
        name: 'Destination Weddings',
        slug: 'destination-weddings',
        shortDescription: 'A celebration away from home.',
        description: 'Updated description',
        displayOrder: 2,
        isPublished: false,
      })
      .expect(200)
    assert.equal(update.body.data.title, 'Destination Weddings')
    assert.equal(update.body.data.name, 'Destination Weddings')
    assert.equal(update.body.data.slug, 'destination-weddings')
    assert.equal(update.body.data.shortDescription, 'A celebration away from home.')
    assert.equal(update.body.data.description, 'Updated description')
    assert.equal(update.body.data.isPublished, false)

    const unpublished = await client.get('/api/public/events').expect(200)
    assert.deepEqual(unpublished.body.data, [])

    await client.patch(`/api/admin/events/${categoryId}`)
      .set('x-csrf-token', csrf.body.data.token)
      .send({ isPublished: true })
      .expect(200)
    const published = await client.get('/api/public/events').expect(200)
    assert.equal(published.body.data.length, 1)
    assert.equal(published.body.data[0].name, 'Destination Weddings')
    assert.equal(published.body.data[0].shortDescription, 'A celebration away from home.')
    assert.equal(published.body.data[0].isPublished, true)
  } finally {
    for (const [Model, key, original] of originals) Model[key] = original
  }
})

test('admin individual events are saved under an existing category and can be filtered by category', async () => {
  const originals = [
    [Admin, 'findOne', Admin.findOne],
    [Admin, 'findById', Admin.findById],
    [AuditLog, 'create', AuditLog.create],
    [Event, 'findById', Event.findById],
    [EventItem, 'create', EventItem.create],
    [EventItem, 'find', EventItem.find],
    [EventItem, 'countDocuments', EventItem.countDocuments],
    [EventItem, 'exists', EventItem.exists],
  ]
  const adminId = new mongoose.Types.ObjectId()
  const categoryId = new mongoose.Types.ObjectId()
  const unknownCategoryId = new mongoose.Types.ObjectId()
  const itemId = new mongoose.Types.ObjectId()
  const hash = await bcrypt.hash('correct-horse-battery-staple', 4)
  let eventItem = null
  Admin.findOne = () => ({ select: async () => ({
    _id: adminId,
    email: 'admin@example.test',
    role: 'admin',
    passwordHash: hash,
  }) })
  Admin.findById = () => ({
    select: () => ({ lean: async () => ({ _id: adminId, email: 'admin@example.test', role: 'admin' }) }),
  })
  AuditLog.create = async () => ({})
  Event.findById = (id) => {
    const category = String(id) === String(categoryId) ? { _id: categoryId } : null
    return {
      select: async () => category,
      then: (resolve, reject) => Promise.resolve(category).then(resolve, reject),
    }
  }
  EventItem.create = async (input) => {
    eventItem = { _id: itemId, ...input }
    return eventItem
  }
  EventItem.find = (filter) => {
    assert.deepEqual(filter, { categoryId: String(categoryId) })
    return { sort: () => ({ skip: () => ({ limit: () => ({ lean: async () => eventItem ? [eventItem] : [] }) }) }) }
  }
  EventItem.countDocuments = async (filter) => {
    assert.deepEqual(filter, { categoryId: String(categoryId) })
    return eventItem ? 1 : 0
  }
  EventItem.exists = async (filter) => {
    if (filter.slug) return eventItem?.slug === filter.slug ? { _id: itemId } : null
    assert.deepEqual(filter, { categoryId })
    return eventItem ? { _id: itemId } : null
  }

  try {
    const client = request.agent(app)
    const initialCsrf = await client.get('/api/auth/csrf').expect(200)
    await client.post('/api/auth/login')
      .set('x-csrf-token', initialCsrf.body.data.token)
      .send({ email: 'admin@example.test', password: 'correct-horse-battery-staple' })
      .expect(200)
    const csrf = await client.get('/api/auth/csrf').expect(200)

    await client.post('/api/admin/event-items')
      .set('x-csrf-token', csrf.body.data.token)
      .send({
        title: 'Garden Wedding Reception',
        categoryId: String(unknownCategoryId),
        coverImage: '/uploads/garden-reception.webp',
        description: 'A reception in the garden.',
      })
      .expect(422)
    assert.equal(eventItem, null)

    const created = await client.post('/api/admin/event-items')
      .set('x-csrf-token', csrf.body.data.token)
      .send({
        title: 'Garden Wedding Reception',
        categoryId: String(categoryId),
        coverImage: '/uploads/garden-reception.webp',
        description: 'A reception in the garden.',
      })
      .expect(201)
    assert.equal(created.body.data.slug, 'garden-wedding-reception')
    assert.equal(created.body.data.categoryId, String(categoryId))
    assert.equal(created.body.data.isPublished, true)

    const listing = await client.get(`/api/admin/event-items?categoryId=${categoryId}`).expect(200)
    assert.equal(listing.body.data.length, 1)
    assert.equal(listing.body.data[0].title, 'Garden Wedding Reception')
    await client.delete(`/api/admin/events/${categoryId}`)
      .set('x-csrf-token', csrf.body.data.token)
      .expect(409)
  } finally {
    for (const [Model, key, original] of originals) Model[key] = original
  }
})

test('dashboard returns content counts for its management cards', async () => {
  const originals = [
    [Admin, 'findOne', Admin.findOne],
    [Admin, 'findById', Admin.findById],
    [Enquiry, 'countDocuments', Enquiry.countDocuments],
    [Enquiry, 'find', Enquiry.find],
    [Enquiry, 'aggregate', Enquiry.aggregate],
    [Review, 'countDocuments', Review.countDocuments],
    [MenuItem, 'countDocuments', MenuItem.countDocuments],
    [Media, 'countDocuments', Media.countDocuments],
    [Service, 'countDocuments', Service.countDocuments],
    [PricingPlan, 'countDocuments', PricingPlan.countDocuments],
  ]
  const adminId = new mongoose.Types.ObjectId()
  const hash = await bcrypt.hash('correct-horse-battery-staple', 4)
  Admin.findOne = () => ({ select: async () => ({
    _id: adminId,
    email: 'admin@example.test',
    role: 'admin',
    passwordHash: hash,
  }) })
  Admin.findById = () => ({
    select: () => ({ lean: async () => ({ _id: adminId, email: 'admin@example.test', role: 'admin' }) }),
  })
  Enquiry.countDocuments = async (filter = {}) => (
    filter.createdAt ? 5
      : filter.status === 'new' ? 2
        : filter.status?.$in ? 3
          : filter.status === 'confirmed' ? 4
            : 6
  )
  Enquiry.find = () => ({ sort: () => ({ limit: () => ({ lean: async () => [] }) }) })
  Enquiry.aggregate = async () => []
  Review.countDocuments = async (filter = {}) => (
    filter.status === 'pending' ? 1
      : filter.status === 'approved' ? 2
        : 3
  )
  MenuItem.countDocuments = async (filter = {}) => filter.isPublished ? 4 : 5
  let galleryCountFilter
  Media.countDocuments = async (filter = {}) => {
    galleryCountFilter = filter
    return 7
  }
  Service.countDocuments = async () => 8
  PricingPlan.countDocuments = async () => 9

  try {
    const client = request.agent(app)
    const csrf = await client.get('/api/auth/csrf').expect(200)
    await client.post('/api/auth/login')
      .set('x-csrf-token', csrf.body.data.token)
      .send({ email: 'admin@example.test', password: 'correct-horse-battery-staple' })
      .expect(200)
    const dashboard = await client.get('/api/admin/dashboard').expect(200)
    assert.deepEqual({
      galleryPhotos: dashboard.body.data.stats.galleryPhotos,
      menuItems: dashboard.body.data.stats.menuItems,
      services: dashboard.body.data.stats.services,
      pricingPackages: dashboard.body.data.stats.pricingPackages,
      totalEnquiries: dashboard.body.data.stats.totalEnquiries,
      reviewCount: dashboard.body.data.stats.reviewCount,
    }, {
      galleryPhotos: 7,
      menuItems: 5,
      services: 8,
      pricingPackages: 9,
      totalEnquiries: 6,
      reviewCount: 3,
    })
    assert.deepEqual(galleryCountFilter, { galleryPlacements: 'events-gallery' })
  } finally {
    for (const [Model, key, original] of originals) Model[key] = original
  }
})

test('public booking endpoints validate before database access and use JSON error envelopes', async () => {
  const client = request.agent(app)
  const csrf = await client.get('/api/auth/csrf').expect(200)
  const response = await client.post('/api/public/enquiries')
    .set('x-csrf-token', csrf.body.data.token)
    .send({
      name: '',
      phone: 'invalid',
      eventType: '',
      eventDate: 'not-a-date',
      guestCount: 0,
    }).expect(422)
  assert.equal(response.body.error.code, 'validation_error')
  assert.ok(response.body.error.details.phone)
  const missing = await request(app).get('/api/does-not-exist').expect(404)
  assert.equal(missing.body.error.code, 'not_found')
})

test('public submissions require session CSRF but not administrator authentication', async () => {
  const client = request.agent(app)
  const eventDate = new Date(Date.now() + 86400000).toISOString().slice(0, 10)
  const enquiry = {
    name: 'API Test Customer',
    phone: '+15555550199',
    email: 'customer@example.test',
    eventType: 'Wedding Events',
    eventDate,
    guestCount: 80,
    requirements: 'Test request only',
  }
  const review = {
    name: 'API Test Reviewer',
    eventType: 'Wedding Events',
    rating: 5,
    review: 'A valid diagnostic review payload.',
  }
  const unauthorized = await client.post('/api/public/enquiries').send(enquiry).expect(403)
  assert.equal(unauthorized.body.error.code, 'csrf_invalid')

  const csrf = await client.get('/api/auth/csrf').expect(200)
  const savedEnquiry = await client.post('/api/public/enquiries')
    .set('x-csrf-token', csrf.body.data.token)
    .send(enquiry)
    .expect(503)
  assert.equal(savedEnquiry.body.error.code, 'database_unavailable')

  const savedReview = await client.post('/api/public/reviews')
    .set('x-csrf-token', csrf.body.data.token)
    .send(review)
    .expect(503)
  assert.equal(savedReview.body.error.code, 'database_unavailable')
})

test('public menu and content contracts preserve exact frontend shapes', async () => {
  const restore = [
    [Category, 'find', Category.find],
    [MenuItem, 'find', MenuItem.find],
    [Content, 'find', Content.find],
  ]
  const categoryId = new mongoose.Types.ObjectId()
  const menuId = new mongoose.Types.ObjectId()
  Category.find = () => ({ sort: () => ({ lean: async () => [{ _id: categoryId, name: 'Vegetarian', slug: 'vegetarian', displayOrder: 1 }] }) })
  MenuItem.find = () => ({ sort: () => ({ lean: async () => [{
    _id: menuId, name: 'Garden Salad', slug: 'garden-salad', description: 'Fresh greens',
    categoryId, foodType: 'veg', image: '/uploads/salad.webp', isAvailable: true, isPublished: true, displayOrder: 0,
  }] }) })
  Content.find = () => ({ sort: () => ({ lean: async () => [{
    _id: new mongoose.Types.ObjectId(), key: 'about.story.paragraphs', title: 'Our Story',
    value: 'First paragraph\n\nSecond paragraph', image: '/uploads/story.webp',
    altText: 'A dining table prepared for an event', isPublished: true,
  }] }) })
  try {
    const menu = await request(app).get('/api/public/menu').expect(200)
    assert.deepEqual(Object.keys(menu.body.data), ['categories', 'items'])
    assert.deepEqual(Object.keys(menu.body.data.categories[0]), ['id', 'name', 'slug', 'displayOrder'])
    assert.deepEqual(Object.keys(menu.body.data.items[0]), [
      'id', 'name', 'slug', 'description', 'categoryId', 'foodType', 'price', 'priceLabel', 'unit',
      'image', 'isAvailable', 'isPublished', 'displayOrder',
    ])
    const content = await request(app).get('/api/public/content').expect(200)
    assert.deepEqual(Object.keys(content.body.data[0]), ['key', 'title', 'value', 'image', 'altText', 'isPublished'])
    assert.equal(content.body.data[0].value, 'First paragraph\n\nSecond paragraph')
    assert.equal(content.body.data[0].image, '/uploads/story.webp')
    assert.equal(content.body.data[0].altText, 'A dining table prepared for an event')
  } finally {
    for (const [Model, key, original] of restore) Model[key] = original
  }
})

test('public event item endpoints return only published items for their category', async () => {
  const originals = [
    [Event, 'findOne', Event.findOne],
    [EventItem, 'find', EventItem.find],
    [EventItem, 'findOne', EventItem.findOne],
  ]
  const categoryId = new mongoose.Types.ObjectId()
  const eventId = new mongoose.Types.ObjectId()
  const category = { _id: categoryId, title: 'Weddings', name: 'Weddings', slug: 'weddings' }
  const eventItem = {
    _id: eventId,
    title: 'Outdoor Wedding Reception',
    slug: 'outdoor-wedding-reception',
    categoryId,
    shortDescription: 'A garden celebration.',
    description: 'A complete event description.',
    coverImage: '/uploads/reception.webp',
    galleryImages: ['/uploads/reception-1.webp'],
    location: 'Garden',
    eventDate: null,
    isPublished: true,
  }
  Event.findOne = (filter) => {
    assert.equal(filter.isPublished, true)
    assert.equal(filter.$or.length, 3)
    assert.equal(filter.$or[0].slug.test('weddings'), true)
    assert.equal(filter.$or[1].name.test('Weddings'), true)
    return { select: () => ({ lean: async () => category }) }
  }
  EventItem.find = (filter) => {
    assert.deepEqual(filter, { categoryId, isPublished: true, status: { $nin: ['draft', 'unpublished', 'archived'] } })
    return { sort: () => ({ lean: async () => [eventItem] }) }
  }
  EventItem.findOne = (filter) => {
    assert.equal(String(filter.categoryId), String(categoryId))
    assert.equal(filter.slug.test('outdoor-wedding-reception'), true)
    assert.equal(filter.isPublished, true)
    return { lean: async () => eventItem }
  }
  try {
    const listing = await request(app)
      .get('/api/public/event-categories/weddings/items')
      .expect(200)
    assert.equal(listing.body.data.length, 1)
    assert.equal(listing.body.data[0].title, eventItem.title)
    assert.equal(listing.body.data[0].category.slug, 'weddings')
    assert.equal(listing.body.data[0].privateNote, undefined)

    const details = await request(app)
      .get('/api/public/event-categories/weddings/items/outdoor-wedding-reception')
      .expect(200)
    assert.equal(details.body.data.id, String(eventId))
    assert.deepEqual(details.body.data.galleryImages, eventItem.galleryImages)
    assert.equal(details.body.data.category.title, 'Weddings')
  } finally {
    for (const [Model, key, original] of originals) Model[key] = original
  }
})

test('public settings only exposes explicitly public business values', async () => {
  const original = Setting.find
  Setting.find = () => ({
    select: () => ({
      sort: () => ({ lean: async () => [
        { key: 'business.phone', value: '+15555550123' },
        { key: 'business.email', value: 'hello@example.test' },
        { key: 'business.socialLinks', value: { instagram: 'https://example.test/masha' } },
      ] }),
    }),
  })
  try {
    const response = await request(app).get('/api/public/settings').expect(200)
    assert.deepEqual(response.body.data, {
      business: {
        phone: '+15555550123',
        email: 'hello@example.test',
        socialLinks: { instagram: 'https://example.test/masha' },
      },
      notifications: { emailConfigured: false },
    })
  } finally {
    Setting.find = original
  }
})

test('admin All reviews includes every status and explicit filters still work', async (t) => {
  const admin = { _id: new mongoose.Types.ObjectId(), email: 'reviews@example.test', role: 'admin' }
  const password = 'reviews-test-password'
  const passwordHash = await bcrypt.hash(password, 4)
  t.mock.method(Admin, 'findOne', () => ({ select: async () => ({ ...admin, passwordHash }) }))
  t.mock.method(Admin, 'findById', () => ({ select: () => ({ lean: async () => admin }) }))
  const reviews = ['pending', 'approved', 'rejected'].map((status) => ({ _id: new mongoose.Types.ObjectId(), status }))
  const matching = (filter) => reviews.filter((review) => !Object.hasOwn(filter, 'status') || review.status === filter.status)
  t.mock.method(Review, 'find', (filter) => ({
    sort: () => ({ skip: () => ({ limit: () => ({ lean: async () => matching(filter) }) }) }),
  }))
  t.mock.method(Review, 'countDocuments', async (filter) => matching(filter).length)

  const client = request.agent(createApp(config, { logger: { error() {}, info() {} } }))
  const csrf = await client.get('/api/auth/csrf').expect(200)
  await client.post('/api/auth/login')
    .set('x-csrf-token', csrf.body.data.token)
    .send({ email: admin.email, password }).expect(200)

  for (const query of ['', '?status=', '?status=%20']) {
    const response = await client.get(`/api/admin/reviews${query}`).expect(200)
    assert.deepEqual(response.body.data.map((review) => review.status), ['pending', 'approved', 'rejected'])
  }
  const filtered = await client.get('/api/admin/reviews?status=pending').expect(200)
  assert.deepEqual(filtered.body.data.map((review) => review.status), ['pending'])
})

test('approved public reviews never expose private admin notes', async () => {
  const original = Review.find
  Review.find = () => ({ sort: () => ({ lean: async () => [{
    _id: new mongoose.Types.ObjectId(), name: 'Customer', eventType: 'Wedding',
    rating: 5, review: 'Excellent service and food.', status: 'approved',
    privateNote: 'internal note', createdAt: new Date(),
  }] }) })
  try {
    const response = await request(app).get('/api/public/reviews').expect(200)
    assert.equal(response.body.data[0].privateNote, undefined)
    assert.equal(response.body.data[0].review, 'Excellent service and food.')
  } finally {
    Review.find = original
  }
})

test('public review submissions remain pending until admin approval', async () => {
  const originals = {
    findOne: Review.findOne,
    create: Review.create,
    find: Review.find,
  }
  const submittedReviews = []
  let duplicateRecord = null
  let publicFilter
  let duplicateSaveCount = 0
  Review.findOne = (filter) => ({
    sort: async () => {
      assert.deepEqual(filter.status, { $in: ['approved', 'pending'] })
      return duplicateRecord
    },
  })
  Review.create = async (input) => {
    assert.equal(input.status, 'pending')
    const record = {
      ...input,
      _id: new mongoose.Types.ObjectId(),
      createdAt: new Date(),
      save: async () => { duplicateSaveCount += 1 },
    }
    submittedReviews.push(record)
    return record
  }
  Review.find = (filter) => ({
    sort: () => ({
      lean: async () => {
        publicFilter = filter
        return submittedReviews.filter((record) => record.status === filter.status)
      },
    }),
  })

  try {
    const client = request.agent(app)
    const csrf = await client.get('/api/auth/csrf').expect(200)
    const response = await client.post('/api/public/reviews')
      .set('x-csrf-token', csrf.body.data.token)
      .send({
        name: 'Pending Reviewer',
        eventType: 'Wedding',
        rating: 5,
        review: 'A wonderful catering experience.',
        status: 'approved',
      })
      .expect(201)
    assert.equal(response.body.data.status, 'pending')

    const publicReviews = await client.get('/api/public/reviews').expect(200)
    assert.equal(publicReviews.body.data.length, 0)
    assert.deepEqual(publicFilter, { status: 'approved' })

    duplicateRecord = submittedReviews[0]
    const duplicate = await client.post('/api/public/reviews')
      .set('x-csrf-token', csrf.body.data.token)
      .send({
        name: 'Pending Reviewer',
        eventType: 'Wedding',
        rating: 5,
        review: 'A wonderful catering experience.',
      })
      .expect(200)
    assert.equal(duplicate.body.data.status, 'pending')
    assert.equal(duplicateRecord.status, 'pending')
    assert.equal(duplicateSaveCount, 0)
    assert.equal(submittedReviews.length, 1)
  } finally {
    Review.findOne = originals.findOne
    Review.create = originals.create
    Review.find = originals.find
  }
})

test('disallowed browser origins are rejected', async () => {
  const localOrigin = await request(app).get('/api/health')
    .set('Origin', 'http://127.0.0.1:5173')
    .expect(200)
  assert.equal(localOrigin.headers['access-control-allow-origin'], 'http://127.0.0.1:5173')
  const response = await request(app).get('/api/health').set('Origin', 'https://untrusted.example').expect(403)
  assert.equal(response.body.error.code, 'origin_not_allowed')
})

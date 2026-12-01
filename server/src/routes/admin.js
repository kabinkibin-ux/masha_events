import express from 'express'
import mongoose from 'mongoose'
import fs from 'node:fs/promises'
import path from 'node:path'
import { modelsByResource, AuditLog, Enquiry, Review, MenuItem, Event, EventItem, Media, Setting, Category } from '../models/index.js'
import { asyncHandler, HttpError } from '../lib/errors.js'
import { listEnvelope, parsePagination } from '../lib/pagination.js'
import { writeAudit } from '../lib/audit.js'
import { requireAdmin, requireCsrf } from '../middleware/auth.js'
import { validateResourceInput } from '../lib/validation.js'

const filterFields = {
  categories: ['isPublished'],
  events: ['isPublished'],
  'event-items': ['categoryId', 'isPublished'],
  'customization-options': ['section', 'category', 'dietary', 'isAvailable', 'isPublished'],
  menu: ['categoryId', 'foodType', 'isAvailable', 'isPublished'],
  services: ['isPublished'],
  pricing: ['isPublished'],
  media: ['isPublished'],
  content: ['isPublished'],
  settings: ['isPublic'],
  enquiries: ['status', 'eventType', 'source'],
  reviews: ['status', 'rating'],
}

const searchableFields = {
  categories: ['name', 'slug'],
  events: ['title', 'name', 'slug', 'shortDescription', 'description'],
  'event-items': ['title', 'slug', 'shortDescription', 'description', 'location'],
  'customization-options': ['name', 'slug', 'description', 'category'],
  menu: ['name', 'slug', 'description'],
  services: ['title', 'name', 'slug', 'description'],
  pricing: ['name', 'slug'],
  media: ['title', 'description', 'altText'],
  content: ['key', 'title', 'value'],
  settings: ['key'],
  enquiries: ['name', 'phone', 'email', 'eventType'],
  reviews: ['name', 'eventType', 'review'],
}

const defaultSorts = {
  categories: { displayOrder: 1, name: 1 },
  events: { displayOrder: 1, title: 1 },
  'event-items': { displayOrder: 1, title: 1 },
  'customization-options': { displayOrder: 1, name: 1 },
  menu: { displayOrder: 1, name: 1 },
  services: { displayOrder: 1, title: 1 },
  pricing: { displayOrder: 1, name: 1 },
  media: { displayOrder: 1, createdAt: -1 },
  content: { key: 1 },
}

const resourceRoutes = express.Router()
resourceRoutes.use(requireAdmin, requireCsrf)

function normalizeInput(resource, Model, input, partial = false) {
  const body = input && typeof input === 'object' && !Array.isArray(input) ? { ...input } : input
  if (!body || typeof body !== 'object') return validateResourceInput(Model.modelName, body, partial)
  delete body.id
  delete body._id
  delete body.createdAt
  delete body.updatedAt
  delete body.__v
  if (resource === 'categories' && body.name !== undefined) {
    body.slug = String(body.name).toLowerCase().trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
    body.isPublished = true
    if (body.displayOrder === undefined) body.displayOrder = 0
  }
  if (resource === 'customization-options' && body.name !== undefined && !body.slug) {
    body.slug = String(body.name).toLowerCase().trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
  }
  if (resource === 'services') {
    if (body.name !== undefined && body.title === undefined) body.title = body.name
    if (body.title !== undefined && body.name === undefined) body.name = body.title
  }
  if (resource === 'events') {
    if (body.name !== undefined && body.title === undefined) body.title = body.name
    if (body.title !== undefined && body.name === undefined) body.name = body.title
    if (!partial && body.title && !body.slug) {
      body.slug = String(body.title).toLowerCase().trim()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '')
    }
    if (body.coverImage !== undefined && body.image === undefined) body.image = body.coverImage
    if (body.image !== undefined && body.coverImage === undefined) body.coverImage = body.image
    if (!partial && body.displayOrder === undefined) body.displayOrder = 0
    if (!partial && body.isPublished === undefined) body.isPublished = true
  }
  if (resource === 'event-items' && !partial) {
    if (body.displayOrder === undefined) body.displayOrder = 0
    if (body.isPublished === undefined) body.isPublished = true
  }
  if (resource === 'enquiries' && body.adminNotes !== undefined && body.privateNote === undefined) {
    body.privateNote = body.adminNotes
  }
  if (resource === 'enquiries') delete body.adminNotes
  return validateResourceInput(Model.modelName, body, partial)
}

function adminRecord(document, resource) {
  const value = typeof document.toObject === 'function' ? document.toObject() : { ...document }
  const id = String(value._id || value.id)
  delete value._id
  delete value.__v
  if (value.privateNote !== undefined) {
    value.adminNotes = value.privateNote
    delete value.privateNote
  }
  if (resource === 'services') {
    value.name = value.name || value.title
    value.title = value.title || value.name
  }
  if (resource === 'menu') {
    const foodTypes = { veg: 'Veg', 'non-veg': 'Non-Veg', vegan: 'Vegan', other: 'Other' }
    value.foodType = foodTypes[value.foodType] || value.foodType
  }
  if (resource === 'media') {
    value.description = value.description || value.title || ''
    value.altText = value.altText || value.alt || ''
  }
  return { ...value, id }
}

async function businessSettings(req) {
  const fields = ['phone', 'email', 'address', 'socialLinks']
  const records = await Setting.find({
    key: { $in: fields.map((field) => `business.${field}`) },
  }).select('key value').lean()
  const business = {}
  records.forEach(({ key, value }) => {
    const field = key.slice('business.'.length)
    if (fields.includes(field)) business[field] = value
  })
  return {
    business,
    notifications: { emailConfigured: Boolean(req.app.locals.notifier.enabled) },
  }
}

function auditRecord(record) {
  return {
    id: String(record._id),
    actor: record.actorId ? { id: String(record.actorId._id), email: record.actorId.email } : null,
    action: record.action,
    resource: record.resource,
    resourceId: record.resourceId,
    ip: record.ip,
    changes: record.changes,
    createdAt: record.createdAt,
  }
}

resourceRoutes.get('/dashboard', asyncHandler(async (_req, res) => {
  const monthStart = new Date()
  monthStart.setDate(1)
  monthStart.setHours(0, 0, 0, 0)
  const [
    totalEnquiries,
    newEnquiries,
    pendingFollowUps,
    confirmedEvents,
    enquiriesThisMonth,
    pendingReviews,
    publishedReviews,
    reviewCount,
    publishedMenuItems,
    galleryPhotos,
    menuItems,
    services,
    pricingPackages,
    recentEnquiries,
    bookingStatus,
  ] = await Promise.all([
    Enquiry.countDocuments(),
    Enquiry.countDocuments({ status: 'new' }),
    Enquiry.countDocuments({ status: { $in: ['contacted', 'quoted', 'in-progress'] } }),
    Enquiry.countDocuments({ status: 'confirmed' }),
    Enquiry.countDocuments({ createdAt: { $gte: monthStart } }),
    Review.countDocuments({ status: 'pending' }),
    Review.countDocuments({ status: 'approved' }),
    Review.countDocuments(),
    MenuItem.countDocuments({ isPublished: true }),
    Media.countDocuments({ galleryPlacements: 'events-gallery' }),
    MenuItem.countDocuments(),
    modelsByResource.services.countDocuments(),
    modelsByResource.pricing.countDocuments(),
    Enquiry.find().sort({ createdAt: -1 }).limit(6).lean(),
    Enquiry.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }, { $sort: { _id: 1 } }]),
  ])
  return res.json({
    data: {
      stats: {
        totalEnquiries,
        newEnquiries,
        pendingFollowUps,
        confirmedEvents,
        enquiriesThisMonth,
        pendingReviews,
        publishedReviews,
        reviewCount,
        publishedMenuItems,
        galleryPhotos,
        menuItems,
        services,
        pricingPackages,
      },
      recentEnquiries: recentEnquiries.map((item) => adminRecord(item, 'enquiries')),
      bookingStatus: bookingStatus.map(({ _id, count }) => ({ status: _id, count })),
    },
  })
}))

resourceRoutes.get('/settings', asyncHandler(async (req, res) => (
  res.json({ data: await businessSettings(req) })
)))

resourceRoutes.patch('/settings', asyncHandler(async (req, res) => {
  const allowed = ['phone', 'email', 'address', 'socialLinks']
  const body = req.body || {}
  const unknown = Object.keys(body).filter((key) => !allowed.includes(key))
  if (unknown.length) throw new HttpError(422, 'Request contains unsupported fields', 'validation_error')
  if (!Object.keys(body).length) throw new HttpError(422, 'Request body cannot be empty', 'validation_error')
  for (const [field, raw] of Object.entries(body)) {
    const value = field === 'socialLinks'
      ? raw
      : String(raw ?? '').trim().slice(0, field === 'email' ? 254 : field === 'address' ? 300 : 40)
    if (field === 'socialLinks' && (!value || typeof value !== 'object' || Array.isArray(value))) {
      throw new HttpError(422, 'Social links must be a JSON object', 'validation_error', { socialLinks: 'Expected an object' })
    }
    if (field === 'socialLinks') {
      const entries = Object.entries(value)
      const valid = entries.length <= 20 && JSON.stringify(value).length <= 2000 && entries.every(([key, url]) => {
        if (!/^[a-z0-9_-]{1,40}$/i.test(key) || typeof url !== 'string' || url.length > 500) return false
        if (!url) return true
        try {
          const parsed = new URL(url)
          return ['http:', 'https:'].includes(parsed.protocol) && !parsed.username && !parsed.password
        } catch {
          return false
        }
      })
      if (!valid) throw new HttpError(422, 'Social links must contain valid HTTP(S) URLs', 'validation_error', { socialLinks: 'Invalid URL or key' })
    }
    if (field === 'email' && value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
      throw new HttpError(422, 'Enter a valid business email', 'validation_error', { email: 'Invalid email address' })
    }
    await Setting.findOneAndUpdate(
      { key: `business.${field}` },
      { $set: { value, isPublic: true } },
      { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true },
    )
  }
  await writeAudit(req, 'update', 'settings', 'business', { fields: Object.keys(body) })
  return res.json({ data: await businessSettings(req) })
}))

resourceRoutes.get('/audit-logs', asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query)
  const filter = {}
  if (req.query.resource && typeof req.query.resource === 'string') filter.resource = req.query.resource.slice(0, 80)
  if (req.query.action && typeof req.query.action === 'string') filter.action = req.query.action.slice(0, 80)
  const [records, total] = await Promise.all([
    AuditLog.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).populate('actorId', 'email').lean(),
    AuditLog.countDocuments(filter),
  ])
  return res.json(listEnvelope(records.map(auditRecord), page, limit, total))
}))

resourceRoutes.get('/audit-logs/:id', asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw new HttpError(400, 'Invalid resource id', 'invalid_id')
  const record = await AuditLog.findById(req.params.id).populate('actorId', 'email').lean()
  if (!record) throw new HttpError(404, 'Audit log was not found', 'not_found')
  return res.json({ data: auditRecord(record) })
}))

resourceRoutes.all('/audit-logs', (_req, _res, next) => next(new HttpError(405, 'Audit logs are immutable', 'method_not_allowed')))
resourceRoutes.all('/audit-logs/:id', (_req, _res, next) => next(new HttpError(405, 'Audit logs are immutable', 'method_not_allowed')))

resourceRoutes.get('/:resource/:id', asyncHandler(async (req, res) => {
  const { resource, id } = req.params
  const Model = modelsByResource[resource]
  if (!Model) throw new HttpError(404, 'Unknown resource', 'not_found')
  if (!mongoose.isValidObjectId(id)) throw new HttpError(400, 'Invalid resource id', 'invalid_id')
  const record = await Model.findById(id)
  if (!record) throw new HttpError(404, 'Resource was not found', 'not_found')
  return res.json({ data: adminRecord(record, resource) })
}))

resourceRoutes.get('/:resource', asyncHandler(async (req, res) => {
  const { resource } = req.params
  const Model = modelsByResource[resource]
  if (!Model) throw new HttpError(404, 'Unknown resource', 'not_found')
  const { page, limit, skip } = parsePagination(req.query)
  const filter = {}
  if (resource === 'media') {
    const placement = typeof req.query.placement === 'string' ? req.query.placement : ''
    if (placement === 'home-gallery' || placement === 'events-gallery') {
      filter.galleryPlacements = placement
    } else if (placement === 'unassigned') {
      filter.galleryPlacements = { $size: 0 }
    }
  }
  for (const field of filterFields[resource] || []) {
    if (!Object.hasOwn(req.query, field)) continue
    const value = req.query[field]
    if (['isPublished', 'isAvailable', 'isPublic'].includes(field)) {
      if (value === 'true' || value === 'false') filter[field] = value === 'true'
    } else if (field === 'rating') {
      const rating = Number(value)
      if (Number.isInteger(rating) && rating >= 1 && rating <= 5) filter[field] = rating
    } else if (field === 'status' && typeof value === 'string') filter[field] = value.toLowerCase().slice(0, 40)
    else if (typeof value === 'string') filter[field] = value.slice(0, 120)
  }
  if (req.query.eventDate && /^\d{4}-\d{2}-\d{2}$/.test(req.query.eventDate)) {
    const start = new Date(`${req.query.eventDate}T00:00:00.000Z`)
    filter.eventDate = { $gte: start, $lt: new Date(start.getTime() + 86400000) }
  }
  if (req.query.submittedDate && /^\d{4}-\d{2}-\d{2}$/.test(req.query.submittedDate)) {
    const start = new Date(`${req.query.submittedDate}T00:00:00.000Z`)
    filter.createdAt = { $gte: start, $lt: new Date(start.getTime() + 86400000) }
  }
  const search = req.query.q ?? req.query.search
  if (search && typeof search === 'string') {
    const term = search.slice(0, 100).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    filter.$or = (searchableFields[resource] || []).map((field) => ({ [field]: { $regex: term, $options: 'i' } }))
  }
  const sort = ['createdAt', 'updatedAt', 'displayOrder', 'name', 'title', 'status', 'eventDate'].includes(req.query.sort)
    ? req.query.sort
    : ''
  const direction = req.query.order === 'asc' ? 1 : -1
  const sortOrder = sort ? { [sort]: direction } : defaultSorts[resource] || { createdAt: -1 }
  const [records, total] = await Promise.all([
    Model.find(filter).sort(sortOrder).skip(skip).limit(limit).lean(),
    Model.countDocuments(filter),
  ])
  const output = records.map((record) => adminRecord(record, resource))
  return res.json(listEnvelope(
    output,
    page,
    limit,
    total,
    resource === 'enquiries',
  ))
}))

resourceRoutes.post('/:resource', asyncHandler(async (req, res) => {
  const { resource } = req.params
  const Model = modelsByResource[resource]
  if (!Model) throw new HttpError(404, 'Unknown resource', 'not_found')
  const input = { ...(req.body || {}) }
  if (resource === 'pricing' && !input.slug && input.name) input.slug = input.name.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
  if (resource === 'content' && !input.title && input.key) input.title = input.key
  if (resource === 'services' && !input.name && input.title) input.name = input.title
  if (resource === 'menu') {
    if (input.foodType === undefined) input.foodType = 'other'
    if (input.displayOrder === undefined) input.displayOrder = 0
    if (input.isAvailable === undefined) input.isAvailable = true
    if (input.isPublished === undefined) input.isPublished = true
  }
  if (resource === 'event-items' && !input.slug && input.title) {
    input.slug = input.title.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
  }
  const validated = normalizeInput(resource, Model, input)
  if (resource === 'menu') {
    const category = await Category.findById(validated.categoryId).select('_id')
    if (!category) throw new HttpError(422, 'The menu category does not exist', 'validation_error', { categoryId: 'Unknown category' })
  }
  if (resource === 'event-items') {
    const category = await Event.findById(validated.categoryId).select('_id')
    if (!category) throw new HttpError(422, 'The event category does not exist', 'validation_error', { categoryId: 'Unknown category' })
  }
  if (resource === 'customization-options' && validated.slug) {
    const baseSlug = validated.slug
    let candidate = baseSlug
    let counter = 2
    while (await Model.exists({ slug: candidate })) {
      candidate = `${baseSlug}-${counter}`
      counter += 1
    }
    validated.slug = candidate
  }
  const record = await Model.create(validated)
  await writeAudit(req, 'create', resource, record._id, { fields: Object.keys(input) })
  return res.status(201).json({ data: adminRecord(record, resource) })
}))

resourceRoutes.patch('/:resource/:id', asyncHandler(async (req, res) => {
  const { resource, id } = req.params
  const Model = modelsByResource[resource]
  if (!Model) throw new HttpError(404, 'Unknown resource', 'not_found')
  if (!mongoose.isValidObjectId(id)) throw new HttpError(400, 'Invalid resource id', 'invalid_id')
  const patch = normalizeInput(resource, Model, req.body, true)
  if (!Object.keys(patch).length) throw new HttpError(422, 'Request body cannot be empty', 'validation_error')
  if (resource === 'menu' && patch.categoryId) {
    const category = await Category.findById(patch.categoryId).select('_id')
    if (!category) throw new HttpError(422, 'The menu category does not exist', 'validation_error', { categoryId: 'Unknown category' })
  }
  if (resource === 'event-items' && patch.categoryId) {
    const category = await Event.findById(patch.categoryId).select('_id')
    if (!category) throw new HttpError(422, 'The event category does not exist', 'validation_error', { categoryId: 'Unknown category' })
  }
  const record = await Model.findByIdAndUpdate(id, { $set: patch }, { new: true, runValidators: true })
  if (!record) throw new HttpError(404, 'Resource was not found', 'not_found')
  await writeAudit(req, 'update', resource, id, { fields: Object.keys(patch) })
  return res.json({ data: adminRecord(record, resource) })
}))

resourceRoutes.delete('/:resource/:id', asyncHandler(async (req, res) => {
  const { resource, id } = req.params
  const Model = modelsByResource[resource]
  if (!Model) throw new HttpError(404, 'Unknown resource', 'not_found')
  if (!mongoose.isValidObjectId(id)) throw new HttpError(400, 'Invalid resource id', 'invalid_id')
  const existing = await Model.findById(id)
  if (!existing) throw new HttpError(404, 'Resource was not found', 'not_found')
  if (resource === 'categories' && await MenuItem.exists({ categoryId: existing._id })) {
    throw new HttpError(409, 'Remove or reassign menu items before deleting this category', 'resource_in_use')
  }
  if (resource === 'events' && await EventItem.exists({ categoryId: existing._id })) {
    throw new HttpError(409, 'Remove or reassign individual events before deleting this category', 'resource_in_use')
  }
  if (resource === 'media') {
    const url = existing.url
    const references = await Promise.all([
      MenuItem.countDocuments({ image: url }),
      modelsByResource.services.countDocuments({ image: url }),
      Event.countDocuments({ $or: [{ image: url }, { coverImage: url }, { galleryImages: url }] }),
      EventItem.countDocuments({ $or: [{ coverImage: url }, { galleryImages: url }] }),
      modelsByResource.content.countDocuments({ image: url }),
    ])
    if (references.some(Boolean)) throw new HttpError(409, 'This image is referenced by website content and cannot be removed', 'resource_in_use')
  }
  const record = await Model.findByIdAndDelete(id)
  if (!record) throw new HttpError(404, 'Resource was not found', 'not_found')
  await writeAudit(req, 'delete', resource, id)
  const uploadedName = /^\/uploads\/([0-9a-f-]{36}\.(?:jpg|png|webp))$/i.exec(record.url || '')?.[1]
  if (resource === 'media' && uploadedName && uploadedName === record.filename &&
      path.basename(record.filename || '') === record.filename) {
    await fs.unlink(path.join(req.app.locals.uploadDir, record.filename)).catch(() => {})
  }
  return res.json({ data: { id, deleted: true } })
}))

export default resourceRoutes

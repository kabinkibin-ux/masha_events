import express from 'express'
import path from 'node:path'
import { Category, MenuItem, Service, PricingPlan, Event, EventItem, CustomizationOption, Media, Content, Setting, Review, Enquiry } from '../models/index.js'
import { asyncHandler, HttpError } from '../lib/errors.js'
import { validateEnquiry, validateReview } from '../lib/validation.js'
import { loadCustomizationCatalog, validateCustomization } from '../lib/customization.js'
import { eventTypes } from '../lib/customizationRules.js'
import { quoteFingerprint } from '../lib/eventPricing.js'
import { requireAdmin, requireCsrf } from '../middleware/auth.js'

const publicRouter = express.Router()

function apiItem(document, overrides = {}) {
  const value = typeof document.toObject === 'function' ? document.toObject({ depopulate: true }) : document
  const result = { ...value, id: String(value._id), ...overrides }
  delete result._id
  delete result.__v
  delete result.createdAt
  delete result.updatedAt
  delete result.privateNote
  return result
}

publicRouter.get('/menu', asyncHandler(async (_req, res) => {
  const [categories, items] = await Promise.all([
    Category.find({ isPublished: true }).sort({ displayOrder: 1, name: 1 }).lean(),
    MenuItem.find({ isPublished: true, isAvailable: true }).sort({ displayOrder: 1, name: 1 }).lean(),
  ])
  return res.json({
    data: {
      categories: categories.map((item) => ({
        id: String(item._id),
        name: item.name,
        slug: item.slug,
        displayOrder: item.displayOrder,
      })),
      items: items.map((item) => ({
        id: String(item._id),
        name: item.name,
        slug: item.slug,
        description: item.description || '',
        categoryId: String(item.categoryId),
        foodType: item.foodType,
        price: item.price ?? null,
        priceLabel: item.priceLabel || '',
        unit: item.unit || '',
        image: item.image || '',
        isAvailable: item.isAvailable,
        isPublished: item.isPublished,
        displayOrder: item.displayOrder,
      })),
    },
  })
}))

for (const [path, Model, filter, sort] of [
  ['/services', Service, { isPublished: true }, { displayOrder: 1, title: 1 }],
  ['/pricing', PricingPlan, { isPublished: true }, { displayOrder: 1, name: 1 }],
  ['/events', Event, { isPublished: true }, { displayOrder: 1, title: 1 }],
  ['/reviews', Review, { status: 'approved' }, { createdAt: -1 }],
]) {
  publicRouter.get(path, asyncHandler(async (_req, res) => {
    res.set('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate')
    const records = await Model.find(filter).sort(sort).lean()
    return res.json({ data: records.map((item) => apiItem(item)) })
  }))
}

publicRouter.get('/gallery', asyncHandler(async (req, res) => {
  const placement = typeof req.query.placement === 'string' ? req.query.placement : ''
  if (!['home-gallery', 'events-gallery'].includes(placement)) {
    throw new HttpError(400, 'A valid gallery placement is required', 'invalid_gallery_placement')
  }
  const records = await Media.find({
    isPublished: true,
    galleryPlacements: placement,
  }).sort({ displayOrder: 1, createdAt: -1 }).lean()
  return res.json({ data: records.map((item) => apiItem(item)) })
}))

const publishedPortfolioEvent = { isPublished: true, status: { $nin: ['draft', 'unpublished', 'archived'] } }

async function hasPublicMediaReference(url) {
  const matchingEvents = await EventItem.distinct('categoryId', {
    ...publishedPortfolioEvent,
    $or: [{ coverImage: url }, { galleryImages: url }, { 'videos.url': url }, { 'videos.thumbnail': url }],
  })
  const references = await Promise.all([
    Event.exists({ isPublished: true, $or: [
      { _id: { $in: matchingEvents } }, { coverImage: url }, { image: url }, { galleryImages: url },
    ] }),
    Media.exists({ url, isPublished: true, 'galleryPlacements.0': { $exists: true } }),
    MenuItem.exists({ image: url, isPublished: true, isAvailable: true }),
    Service.exists({ image: url, isPublished: true }),
    Content.exists({ image: url, isPublished: true }),
    CustomizationOption.exists({ image: url, isPublished: true, isAvailable: true }),
  ])
  return references.some(Boolean)
}

publicRouter.get('/event-media/:kind/:filename', asyncHandler(async (req, res, next) => {
  const { kind, filename } = req.params
  const valid = kind === 'photo' ? /^[a-f0-9-]{36}\.(jpg|png|webp)$/i
    : kind === 'video' ? /^[a-f0-9-]{36}\.(mp4|webm)$/i : null
  const notFound = () => new HttpError(404, 'Event media was not found', 'not_found')
  if (!valid?.test(filename)) throw notFound()
  const directory = kind === 'photo' ? req.app.locals.uploadDir : req.app.locals.videoUploadDir
  const send = () => {
    res.set('Cache-Control', 'private, no-store')
    res.sendFile(filename, { root: path.join(directory, '.portfolio'), cacheControl: false }, (error) => {
      if (error) next(error.status === 404 ? notFound() : error)
    })
  }
  if (req.session?.adminId) return requireAdmin(req, res, send)
  if (!await hasPublicMediaReference(`/api/public/event-media/${kind}/${filename}`)) throw notFound()
  return send()
}))

publicRouter.get('/event-categories', asyncHandler(async (_req, res) => {
  res.set('Cache-Control', 'no-store')
  const categories = await Event.find({ isPublished: true }).sort({ displayOrder: 1, title: 1 }).lean()
  const counts = await EventItem.aggregate([
    { $match: { ...publishedPortfolioEvent, categoryId: { $in: categories.map((category) => category._id) } } },
    { $group: { _id: '$categoryId', count: { $sum: 1 } } },
  ])
  const countByCategory = new Map(counts.map(({ _id, count }) => [String(_id), count]))
  return res.json({ data: categories.map((category) => ({
    ...apiItem(category),
    eventCount: countByCategory.get(String(category._id)) || 0,
  })) })
}))

function publicEventItem(item, category) {
  return {
    id: String(item._id),
    title: item.title,
    slug: item.slug,
    category: {
      title: category.title || category.name,
      slug: category.slug,
    },
    shortDescription: item.shortDescription || '',
    description: item.description || '',
    coverImage: item.coverImage,
    galleryImages: item.galleryImages || [],
    galleryCaptions: item.galleryCaptions || [],
    videos: item.videos || [],
    location: item.location || '',
    venue: item.venue || '',
    eventDate: item.eventDate || null,
  }
}

publicRouter.get('/event-categories/:categorySlug/items/:eventSlug', asyncHandler(async (req, res) => {
  res.set('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate')
  const slug = String(req.params.categorySlug).toLowerCase().trim()
  const eventSlug = String(req.params.eventSlug).toLowerCase().trim()
  const category = await Event.findOne({
    $or: [
      { slug: new RegExp(`^${slug.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') },
      { name: new RegExp(`^${slug.replace(/[-_]+/g, ' ').replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') },
      { title: new RegExp(`^${slug.replace(/[-_]+/g, ' ').replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') },
    ],
    isPublished: true,
  }).select('title name slug').lean()
  if (!category) throw new HttpError(404, 'Event category was not found', 'not_found')
  const item = await EventItem.findOne({
    categoryId: category._id,
    slug: new RegExp(`^${eventSlug.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i'),
    ...publishedPortfolioEvent,
  }).lean()
  if (!item) throw new HttpError(404, 'Event was not found', 'not_found')
  return res.json({ data: publicEventItem(item, category) })
}))

publicRouter.get('/meal-bundles', asyncHandler(async (_req, res) => {
  const { bundles } = await loadCustomizationCatalog()
  return res.json({ data: bundles })
}))

publicRouter.get('/customization', asyncHandler(async (_req, res) => {
  res.set('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate')
  const { records, ...catalog } = await loadCustomizationCatalog()
  const mapped = records.map((item) => ({
    id: item.slug || String(item._id),
    _id: String(item._id),
    section: item.section,
    name: item.name,
    slug: item.slug,
    description: item.description || '',
    category: item.category || '',
    dietary: item.dietary || 'all',
    pricingType: item.pricingType || 'per-person',
    price: item.price ?? 0,
    unitLabel: item.unitLabel || '',
    defaultQuantity: item.defaultQuantity ?? 1,
    defaultHours: item.defaultHours ?? 1,
    image: item.image || '',
    isAvailable: item.isAvailable !== false,
  }))
  return res.json({
    data: {
      ...catalog,
      eventTypes: mapped.filter((item) => item.section === 'event-type'),
      foodItems: mapped.filter((item) => item.section === 'food'),
      cateringOptions: mapped.filter((item) => item.section === 'catering'),
      additionalServices: mapped.filter((item) => item.section === 'additional'),
    },
  })
}))

publicRouter.get('/event-categories/:categorySlug/items', asyncHandler(async (req, res) => {
  res.set('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate')
  const slug = String(req.params.categorySlug).toLowerCase().trim()
  const category = await Event.findOne({
    $or: [
      { slug: new RegExp(`^${slug.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') },
      { name: new RegExp(`^${slug.replace(/[-_]+/g, ' ').replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') },
      { title: new RegExp(`^${slug.replace(/[-_]+/g, ' ').replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') },
    ],
    isPublished: true,
  }).select('title name slug').lean()
  if (!category) throw new HttpError(404, 'Event category was not found', 'not_found')
  const location = typeof req.query.location === 'string' ? req.query.location.trim().slice(0, 180) : ''
  const items = await EventItem.find({
    categoryId: category._id,
    ...publishedPortfolioEvent,
    ...(location && { location: new RegExp(`^${location.replace(/[.*+?^$${}()|[\]\\]/g, '\\$&')}$`, 'i') }),
  })
    .sort({ displayOrder: 1, title: 1 })
    .lean()
  return res.json({ data: items.map((item) => publicEventItem(item, category)) })
}))

function contentRecord(item) {
  return {
    key: item.key,
    title: item.title,
    value: item.value,
    image: item.image || '',
    altText: item.altText || '',
    isPublished: item.isPublished,
  }
}

publicRouter.get('/content', asyncHandler(async (_req, res) => {
  const records = await Content.find({ isPublished: true }).sort({ key: 1 }).lean()
  return res.json({ data: records.map(contentRecord) })
}))

publicRouter.get('/content/:key', asyncHandler(async (req, res) => {
  const item = await Content.findOne({ key: req.params.key.toLowerCase(), isPublished: true }).lean()
  if (!item) return res.status(404).json({ error: { code: 'not_found', message: 'Content was not found' } })
  return res.json({ data: contentRecord(item) })
}))

publicRouter.get('/settings', asyncHandler(async (_req, res) => {
  const contactKeys = {
    phone: 'phone',
    'business.phone': 'phone',
    'contact.phone': 'phone',
    email: 'email',
    'business.email': 'email',
    'contact.email': 'email',
    address: 'address',
    'business.address': 'address',
    'contact.address': 'address',
    'business.socialLinks': 'socialLinks',
    'contact.socialLinks': 'socialLinks',
  }
  const records = await Setting.find({ isPublic: true, key: { $in: Object.keys(contactKeys) } }).select('key value').sort({ key: 1 }).lean()
  const business = {}
  for (const { key, value } of records) {
    const publicKey = contactKeys[key]
    if (publicKey && !Object.hasOwn(business, publicKey)) business[publicKey] = value
  }
  return res.json({ data: { business, notifications: { emailConfigured: Boolean(_req.app.locals.notifier.enabled) } } })
}))

publicRouter.post('/enquiries', requireCsrf, asyncHandler(async (req, res) => {
  const input = req.body || {}
  const values = validateEnquiry(input)
  if (values.source === 'customization') {
    values.customization = validateCustomization(input.customization, values, await loadCustomizationCatalog())
    const quotation = values.customization.quotation
    if ((input.customization.quoteVersion || quotation.lines.length) && input.customization.quoteVersion !== quoteFingerprint(quotation)) {
      throw new HttpError(409, 'Pricing has changed. Review the revised estimate before sending your enquiry.', 'quote_changed', { quotation })
    }
    values.eventType = eventTypes.find(({ id }) => id === values.customization.eventTypeId).name
    values.requirements = values.customization.eventNotes
  }
  const enquiry = await Enquiry.create(values)
  req.app.locals.notifier.notify(
    'New website event enquiry',
    `A new enquiry was submitted.\nName: ${enquiry.name}\nPhone: ${enquiry.phone}\nEmail: ${enquiry.email || 'not provided'}\nEvent: ${enquiry.eventType}\nDate: ${enquiry.eventDate.toISOString().slice(0, 10)}\nGuests: ${enquiry.guestCount}`,
  )
  return res.status(201).json({ data: { id: String(enquiry._id), status: enquiry.status } })
}))

publicRouter.post('/reviews', requireCsrf, asyncHandler(async (req, res) => {
  const validated = validateReview(req.body || {})
  const tenMinutesAgo = new Date(Date.now() - 10 * 60 * 1000)
  const existing = await Review.findOne({
    name: validated.name,
    eventType: validated.eventType,
    rating: validated.rating,
    review: validated.review,
    status: { $in: ['approved', 'pending'] },
    createdAt: { $gte: tenMinutesAgo },
  }).sort({ createdAt: -1 })
  if (existing) {
    return res.status(200).json({ data: { id: String(existing._id), status: existing.status } })
  }
  const review = await Review.create({ ...validated, status: 'pending' })
  req.app.locals.notifier.notify(
    'New website review submitted for moderation',
    `A review was submitted by ${review.name} (${review.rating}/5).`,
  )
  return res.status(201).json({ data: { id: String(review._id), status: review.status } })
}))

export default publicRouter

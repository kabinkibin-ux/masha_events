import mongoose from 'mongoose'
import { HttpError } from './errors.js'

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const phonePattern = /^\+?[0-9]{7,15}$/
const safeSlug = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const safeKey = /^[a-z0-9]+(?:[.-][a-z0-9]+)*$/

export function validateEnquiry(input) {
  const value = {
    name: cleanString(input.name, 120),
    phone: cleanString(input.phone, 24),
    email: cleanString(input.email, 254).toLowerCase(),
    eventType: cleanString(input.eventType, 120),
    eventDate: input.eventDate,
    guestCount: Number(input.guestCount),
    requirements: cleanString(input.requirements, 2000),
    source: input.source === 'customization' ? 'customization' : 'website',
  }
  const errors = {}
  if (value.name.length < 2) errors.name = 'Enter a name of at least 2 characters'
  if (!phonePattern.test(value.phone)) errors.phone = 'Enter 7 to 15 digits, optionally preceded by +'
  if (value.email && (!emailPattern.test(value.email) || value.email.length > 254)) errors.email = 'Enter a valid email address'
  if (value.eventType.length < 2) errors.eventType = 'Event type is required'
  const date = new Date(value.eventDate)
  if (!value.eventDate || Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== String(value.eventDate).slice(0, 10)) {
    errors.eventDate = 'Enter a valid event date'
  } else if (date.getTime() < new Date(new Date().toISOString().slice(0, 10)).getTime()) {
    errors.eventDate = 'Event date cannot be in the past'
  } else {
    value.eventDate = date
  }
  if (!Number.isInteger(value.guestCount) || value.guestCount < 1 || value.guestCount > 100000) errors.guestCount = 'Guest count must be between 1 and 100000'
  if (Object.keys(errors).length) throw new HttpError(422, 'Please correct the submitted fields', 'validation_error', errors)
  return value
}

export function validateReview(input) {
  const value = {
    name: cleanString(input.name, 120),
    eventType: cleanString(input.eventType, 120),
    rating: Number(input.rating),
    review: cleanString(input.review, 1000),
  }
  const errors = {}
  if (value.name.length < 2) errors.name = 'Enter a name of at least 2 characters'
  if (value.eventType.length < 2) errors.eventType = 'Event type is required'
  if (!Number.isInteger(value.rating) || value.rating < 1 || value.rating > 5) errors.rating = 'Rating must be between 1 and 5'
  if (value.review.length < 10) errors.review = 'Review must contain at least 10 characters'
  if (Object.keys(errors).length) throw new HttpError(422, 'Please correct the submitted fields', 'validation_error', errors)
  return value
}

export function validateResourceInput(modelName, input, partial = false) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw new HttpError(422, 'Request body must be an object', 'validation_error')
  const allowedByModel = {
    Category: ['name', 'slug', 'displayOrder', 'isPublished'],
    MenuItem: ['name', 'slug', 'description', 'categoryId', 'foodType', 'price', 'priceLabel', 'unit', 'image', 'isAvailable', 'isPublished', 'displayOrder'],
    Service: ['title', 'name', 'slug', 'description', 'action', 'modalDescription', 'details', 'image', 'alt', 'isPublished', 'displayOrder'],
    PricingPlan: ['name', 'slug', 'description', 'inclusions', 'price', 'priceLabel', 'currency', 'unit', 'isPublished', 'displayOrder'],
    Event: ['title', 'name', 'slug', 'shortDescription', 'description', 'category', 'image', 'coverImage', 'galleryImages', 'alt', 'eventDate', 'isPublished', 'displayOrder'],
    EventItem: ['title', 'slug', 'categoryId', 'shortDescription', 'description', 'coverImage', 'galleryImages', 'location', 'eventDate', 'displayOrder', 'isPublished'],
    CustomizationOption: ['section', 'name', 'slug', 'description', 'category', 'dietary', 'pricingType', 'price', 'unitLabel', 'defaultQuantity', 'defaultHours', 'image', 'isAvailable', 'isPublished', 'displayOrder'],
    Media: ['title', 'alt', 'description', 'altText', 'url', 'filename', 'mimeType', 'size', 'galleryPlacements', 'isPublished', 'displayOrder'],
    Content: ['key', 'title', 'value', 'image', 'altText', 'isPublished'],
    Setting: ['key', 'value', 'isPublic'],
    Enquiry: ['name', 'phone', 'email', 'eventType', 'eventDate', 'guestCount', 'requirements', 'status', 'privateNote'],
    Review: ['name', 'eventType', 'rating', 'review', 'status', 'privateNote'],
  }
  const allowed = allowedByModel[modelName]
  if (!allowed) throw new HttpError(404, 'Unknown resource', 'not_found')
  const output = {}
  for (const key of allowed) if (Object.hasOwn(input, key)) output[key] = input[key]
  // Silently ignore unsupported fields — output already contains only allowed keys
  if (!partial && !Object.keys(output).length) throw new HttpError(422, 'Request body cannot be empty', 'validation_error')
  if (output.slug) {
    output.slug = String(output.slug).trim().toLowerCase()
    if (!safeSlug.test(output.slug)) {
      throw new HttpError(422, 'Slug must contain lowercase letters, numbers, and hyphens', 'validation_error', { slug: 'Invalid slug' })
    }
  }
  if (output.key && !safeKey.test(String(output.key))) throw new HttpError(422, 'Key must use lowercase dot- or hyphen-separated segments', 'validation_error', { key: 'Invalid key' })
  for (const field of ['image', 'coverImage']) {
    if (typeof output[field] === 'string') {
      output[field] = output[field].trim()
      if (output[field] && !isImageUrl(output[field])) {
        throw new HttpError(422, `${field} must be a local path or HTTP(S) URL`, 'validation_error', { [field]: 'Invalid image URL' })
      }
    }
  }
  if (output.categoryId && !mongoose.isValidObjectId(output.categoryId)) throw new HttpError(422, 'Invalid categoryId', 'validation_error', { categoryId: 'Invalid identifier' })
  if (modelName === 'EventItem') validateEventItem(output, partial)
  return output
}

function validateEventItem(value, partial) {
  const errors = {}
  const checkText = (field, label, max, required = false) => {
    if (!Object.hasOwn(value, field)) {
      if (!partial && required) errors[field] = `${label} is required`
      return
    }
    if (typeof value[field] !== 'string' || value[field].trim().length > max ||
        (required && !value[field].trim())) {
      errors[field] = required ? `${label} is required` : `${label} must be ${max} characters or fewer`
    } else {
      value[field] = value[field].trim()
    }
  }
  checkText('title', 'Event title', 180, true)
  checkText('slug', 'Event slug', 200, true)
  checkText('shortDescription', 'Short description', 500)
  checkText('description', 'Description', 6000)
  checkText('location', 'Location', 180)

  if (!Object.hasOwn(value, 'categoryId')) {
    if (!partial) errors.categoryId = 'Select an event category'
  } else if (!mongoose.isValidObjectId(value.categoryId)) {
    errors.categoryId = 'Select a valid event category'
  }

  if (Object.hasOwn(value, 'slug') && !safeSlug.test(value.slug)) {
    errors.slug = 'Use lowercase letters, numbers, and hyphens'
  }

  for (const field of ['coverImage']) {
    if (Object.hasOwn(value, field) && value[field]) {
      if (typeof value[field] !== 'string' || !isImageUrl(value[field])) {
        errors[field] = 'Choose an uploaded image or enter a valid HTTP(S) image URL'
      }
    }
  }

  if (Object.hasOwn(value, 'galleryImages')) {
    if (!Array.isArray(value.galleryImages) || value.galleryImages.length > 30 ||
        value.galleryImages.some((url) => typeof url !== 'string' || url.length > 1000 || !isImageUrl(url))) {
      errors.galleryImages = 'Choose up to 30 valid gallery images'
    } else {
      value.galleryImages = value.galleryImages.map((url) => url.trim())
    }
  }

  if (Object.hasOwn(value, 'eventDate')) {
    if (value.eventDate === '' || value.eventDate === null) {
      value.eventDate = null
    } else {
      const date = new Date(value.eventDate)
      const dateString = typeof value.eventDate === 'string' ? value.eventDate : ''
      if (Number.isNaN(date.getTime()) || (dateString && (
        !/^\d{4}-\d{2}-\d{2}$/.test(dateString) ||
        date.toISOString().slice(0, 10) !== dateString
      ))) errors.eventDate = 'Enter a valid event date'
      else value.eventDate = date
    }
  }

  if (Object.hasOwn(value, 'displayOrder') &&
      (!Number.isInteger(value.displayOrder) || value.displayOrder < 0 || value.displayOrder > 100000)) {
    errors.displayOrder = 'Display order must be a whole number from 0 to 100000'
  }
  if (Object.hasOwn(value, 'isPublished') && typeof value.isPublished !== 'boolean') {
    errors.isPublished = 'Published must be true or false'
  }
  if (Object.hasOwn(value, 'galleryPlacements')) {
    if (!Array.isArray(value.galleryPlacements) ||
        value.galleryPlacements.length > 2 ||
        value.galleryPlacements.some((placement) => !['home-gallery', 'events-gallery'].includes(placement))) {
      errors.galleryPlacements = 'Choose Homepage Gallery, Events Gallery, or no gallery assignment'
    } else {
      value.galleryPlacements = [...new Set(value.galleryPlacements)]
    }
  }

  if (Object.keys(errors).length) {
    throw new HttpError(422, 'Please correct the submitted fields', 'validation_error', errors)
  }
}

function isImageUrl(value) {
  if (typeof value !== 'string') return false
  const trimmed = value.trim()
  if (!trimmed) return false
  if (/^\/?uploads\/[a-z0-9._-]+$/i.test(trimmed)) return true
  if (/^\/?(?:images|assets|src\/assets)\/[^\s]+$/i.test(trimmed)) return true
  if (/^(?:data:image\/[a-z0-9.+_-]+;base64,|blob:)/i.test(trimmed)) return true
  if (/^(?:\/|[a-z0-9_.-]+\/)[^\s]+\.(?:jpe?g|png|webp|gif|avif|svg|jfif)$/i.test(trimmed)) return true
  try {
    const url = new URL(trimmed)
    return ['http:', 'https:'].includes(url.protocol) && !url.username && !url.password
  } catch {
    return false
  }
}

function cleanString(value, maxLength) {
  if (value === undefined || value === null) return ''
  return String(value).trim().slice(0, maxLength)
}

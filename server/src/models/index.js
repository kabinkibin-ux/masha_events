import mongoose from 'mongoose'

const { Schema } = mongoose
const baseOptions = { timestamps: true, versionKey: false, strict: true, bufferCommands: false }
const strings = (max = 500) => ({ type: String, trim: true, maxlength: max })
const publishedFields = {
  isPublished: { type: Boolean, default: false, index: true },
  displayOrder: { type: Number, default: 0 },
}

function model(name, definition, indexes = []) {
  const schema = new Schema(definition, baseOptions)
  for (const index of indexes) {
    if (Array.isArray(index)) schema.index(...index)
    else schema.index(index)
  }
  return mongoose.models[name] || mongoose.model(name, schema)
}

export const Admin = model('Admin', {
  email: { ...strings(254), required: true, unique: true, lowercase: true, index: true },
  role: { type: String, enum: ['admin'], default: 'admin' },
  passwordHash: { type: String, required: true, select: false },
  passwordChangedAt: Date,
})

export const Category = model('Category', {
  name: { ...strings(100), required: true },
  slug: { ...strings(120), required: true, unique: true, lowercase: true },
  ...publishedFields,
}, [{ isPublished: 1, displayOrder: 1 }])

export const MenuItem = model('MenuItem', {
  name: { ...strings(140), required: true },
  slug: { ...strings(160), required: true, unique: true, lowercase: true },
  description: strings(2000),
  categoryId: { type: Schema.Types.ObjectId, ref: 'Category', required: true, index: true },
  foodType: { type: String, enum: ['veg', 'non-veg', 'vegan', 'other'], lowercase: true, default: 'other' },
  price: { type: Number, min: 0 },
  priceLabel: strings(80),
  unit: strings(80),
  eventPricePaise: Number,
  image: strings(1000),
  bulkImportId: { type: String, unique: true, sparse: true },
  bulkImageHash: { type: String, unique: true, sparse: true },
  isAvailable: { type: Boolean, default: true },
  ...publishedFields,
}, [{ isPublished: 1, displayOrder: 1 }])

export const Service = model('Service', {
  title: { ...strings(140), required: true },
  name: strings(140),
  slug: { ...strings(160), required: true, unique: true, lowercase: true },
  shortDescription: strings(500),
  description: strings(3000),
  action: strings(120),
  modalDescription: strings(1000),
  details: { type: [String], default: [] },
  image: strings(1000),
  alt: strings(300),
  ...publishedFields,
})

export const PricingPlan = model('PricingPlan', {
  name: { ...strings(120), required: true },
  slug: { ...strings(140), required: true, unique: true, lowercase: true },
  description: strings(1000),
  inclusions: { type: [String], default: [] },
  addOns: { type: [String], default: [] },
  image: strings(1000),
  priceMethod: { type: String, enum: ['per-guest', 'per-event', 'combined', ''] },
  guestPaise: Number,
  eventPaise: Number,
  mealAllowancePaise: Number,
  defaultBundleId: { type: String, default: '' },
  eligibleBundleIds: { type: [String], default: undefined },
  includedServiceIds: { type: [String], default: undefined },
  minimumGuests: Number,
  allowDishExtras: { type: Boolean, default: true },
  price: { type: Number, min: 0 },
  priceLabel: strings(80),
  currency: { type: String, default: 'INR', maxlength: 3 },
  unit: strings(80),
  ...publishedFields,
})

export const MealBundle = model('MealBundle', {
  name: { ...strings(140), required: true },
  slug: { ...strings(160), required: true, unique: true, lowercase: true },
  description: { ...strings(500), required: true },
  image: { ...strings(1000), required: true },
  dietary: { type: String, enum: ['vegetarian', 'non-vegetarian'], required: true },
  dishIds: [{ type: Schema.Types.ObjectId, ref: 'MenuItem' }],
  dishNames: { type: [{ type: String, trim: true, maxlength: 140 }], default: [] },
  pricePaise: { type: Number, min: 0 },
  minimumGuests: { type: Number, default: 1 },
  isAvailable: { type: Boolean, default: true },
  ...publishedFields,
})

export const Event = model('Event', {
  title: { ...strings(140), required: true },
  name: strings(140),
  slug: { ...strings(160), required: true, unique: true, lowercase: true },
  description: strings(3000),
  shortDescription: strings(500),
  category: strings(100),
  image: strings(1000),
  coverImage: strings(1000),
  galleryImages: { type: [String], default: [] },
  alt: strings(300),
  eventDate: Date,
  ...publishedFields,
})

export const EventItem = model('EventItem', {
  title: { ...strings(180), required: true },
  slug: { ...strings(200), required: true, lowercase: true },
  categoryId: { type: Schema.Types.ObjectId, ref: 'Event', required: true, index: true },
  shortDescription: strings(500),
  description: strings(6000),
  coverImage: strings(1000),
  galleryImages: { type: [{ type: String, trim: true, maxlength: 1000 }], default: [] },
  location: strings(180),
  venue: strings(180),
  galleryCaptions: { type: [{ type: String, maxlength: 300 }], default: undefined },
  videos: { type: [new Schema({
    url: { ...strings(1000), required: true },
    title: strings(180),
    thumbnail: strings(1000),
  }, { _id: false })], default: undefined },
  status: { type: String, enum: ['draft', 'published', 'unpublished', 'archived'] },
  creationKey: { type: String, unique: true, sparse: true },
  eventDate: { type: Date, default: null },
  ...publishedFields,
}, [
  { categoryId: 1, isPublished: 1, displayOrder: 1 },
  [{ categoryId: 1, slug: 1 }, { unique: true }],
])

export const Media = model('Media', {
  title: strings(180),
  alt: strings(300),
  description: strings(500),
  altText: strings(300),
  url: { ...strings(1000), required: true },
  filename: { ...strings(200), required: true },
  mimeType: { ...strings(80), required: true },
  size: { type: Number, required: true, min: 1 },
  galleryPlacements: {
    type: [String],
    enum: ['home-gallery', 'events-gallery'],
    default: [],
    index: true,
  },
  ...publishedFields,
}, [{ galleryPlacements: 1, isPublished: 1, displayOrder: 1 }])

export const Content = model('Content', {
  key: { ...strings(120), required: true, unique: true, lowercase: true },
  title: { ...strings(240), required: true },
  value: { type: String, trim: true, maxlength: 10000, required: true },
  image: { type: String, trim: true, maxlength: 1000, default: '' },
  altText: { type: String, trim: true, maxlength: 300, default: '' },
  ...publishedFields,
})

export const Setting = model('Setting', {
  key: { ...strings(120), required: true, unique: true, lowercase: true },
  value: { type: Schema.Types.Mixed },
  isPublic: { type: Boolean, default: false, index: true },
})

export const Enquiry = model('Enquiry', {
  name: { ...strings(120), required: true },
  phone: { ...strings(24), required: true },
  email: { ...strings(254), lowercase: true },
  eventType: { ...strings(120), required: true },
  eventDate: { type: Date, required: true },
  guestCount: { type: Number, required: true, min: 1, max: 100000 },
  requirements: strings(2000),
  customization: Schema.Types.Mixed,
  status: { type: String, enum: ['new', 'contacted', 'quoted', 'confirmed', 'completed', 'cancelled', 'in-progress', 'closed', 'spam'], lowercase: true, default: 'new', index: true },
  privateNote: strings(5000),
  source: strings(100),
})

export const Review = model('Review', {
  name: { ...strings(120), required: true },
  eventType: { ...strings(120), required: true },
  rating: { type: Number, required: true, min: 1, max: 5 },
  review: { ...strings(1000), required: true },
  status: { type: String, enum: ['pending', 'approved', 'rejected'], lowercase: true, default: 'pending', index: true },
  privateNote: strings(3000),
})

export const VideoTestimonial = model('VideoTestimonial', {
  customerName: { ...strings(120), default: '' },
  eventType: { ...strings(120), default: '' },
  videoUrl: { ...strings(1000), required: true },
  storageKey: { ...strings(100), required: true, match: /^[0-9a-f-]{36}\.(mp4|webm)$/ },
  posterUrl: { ...strings(1000), default: '' },
  mimeType: { type: String, enum: ['video/mp4', 'video/webm'], required: true },
  size: { type: Number, required: true, min: 1, max: 104857600 },
  duration: { type: Number, min: 0, max: 86400, default: null },
  isPublished: { type: Boolean, default: true, index: true },
}, [{ isPublished: 1, createdAt: -1 }])

export const AuditLog = model('AuditLog', {
  actorId: { type: Schema.Types.ObjectId, ref: 'Admin', required: true },
  action: { ...strings(80), required: true },
  resource: { ...strings(80), required: true },
  resourceId: strings(100),
  ip: strings(80),
  changes: { type: Schema.Types.Mixed, default: {} },
}, [{ createdAt: -1 }])

export const CustomizationOption = model('CustomizationOption', {
  section: {
    type: String,
    enum: ['event-type', 'food', 'catering', 'additional'],
    required: true,
    index: true,
  },
  name: { ...strings(140), required: true },
  slug: { ...strings(160), required: true, unique: true, lowercase: true },
  description: strings(1000),
  category: strings(80),
  dietary: { type: String, enum: ['all', 'vegetarian', 'non-vegetarian'], lowercase: true, default: 'all' },
  isUpgrade: { type: Boolean, default: false },
  eventPricePaise: Number,
  upgradePaise: Number,
  eventPriceUnit: { type: String, enum: ['per-guest', 'per-event', 'per-counter', 'per-staff', 'per-unit', ''] },
  menuScope: { type: String, enum: ['all', 'premium'], default: 'all' },
  pricingType: {
    type: String,
    enum: ['per-person', 'per-unit', 'fixed', 'per-hour', 'quote'],
    default: 'per-person',
  },
  price: { type: Number, min: 0, default: 0 },
  unitLabel: strings(60),
  defaultQuantity: { type: Number, min: 1, default: 1 },
  defaultHours: { type: Number, min: 1, default: 1 },
  image: strings(1000),
  isAvailable: { type: Boolean, default: true },
  ...publishedFields,
}, [{ section: 1, isPublished: 1, displayOrder: 1 }])

export const modelsByResource = {
  categories: Category,
  menu: MenuItem,
  services: Service,
  pricing: PricingPlan,
  'meal-bundles': MealBundle,
  events: Event,
  'event-items': EventItem,
  'customization-options': CustomizationOption,
  media: Media,
  content: Content,
  settings: Setting,
  enquiries: Enquiry,
  reviews: Review,
}

import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import bcrypt from 'bcryptjs'
import mongoose from 'mongoose'
import { createApp } from '../src/app.js'
import { getConfig } from '../src/config/env.js'
import { Admin, AuditLog, Content, CustomizationOption, Event, EventItem, Media, MenuItem, Service, Setting } from '../src/models/index.js'

export const email = 'portfolio-fixture@example.test'
export const password = 'portfolio-fixture-password'
const id = () => new mongoose.Types.ObjectId()
function valuesAt(row, [key, ...rest]) {
  if (!key) return Array.isArray(row) ? row : [row]
  if (Array.isArray(row) && !/^\d+$/.test(key)) return row.flatMap((item) => valuesAt(item, [key, ...rest]))
  return valuesAt(row?.[key], rest)
}
const matches = (row, filter = {}) => Object.entries(filter).every(([key, value]) => {
  if (key === '$or') return value.some((condition) => matches(row, condition))
  const fields = valuesAt(row, key.split('.'))
  if (value?.$nin) return fields.every((field) => !value.$nin.includes(field))
  return fields.some((field) => {
    if (value instanceof RegExp) return value.test(field || '')
    if (value?.$in) return value.$in.some((entry) => String(entry) === String(field))
    if (value?.$exists) return field !== undefined
    return String(field) === String(value)
  })
})
function query(get) {
  let offset = 0
  let limit = Infinity
  const result = () => {
    const value = get()
    return Array.isArray(value) ? value.slice(offset, offset + limit) : value
  }
  return {
    sort() { return this }, select() { return this },
    skip(value) { offset = value; return this }, limit(value) { limit = value; return this },
    lean: async () => result(), then: (resolve, reject) => Promise.resolve().then(result).then(resolve, reject),
  }
}

export async function createPortfolioFixture() {
  assert.equal(mongoose.connection.readyState, 0)
  const scratch = await fs.mkdtemp(path.join(os.tmpdir(), 'masha-portfolio-'))
  const config = getConfig({
    NODE_ENV: 'test', SESSION_SECRET: 'fixture-not-for-production-123456789',
    MONGODB_URI: '', UPLOAD_DIR: path.join(scratch, 'photos'), VIDEO_UPLOAD_DIR: path.join(scratch, 'videos'),
  })
  const admin = { _id: id(), email, role: 'admin', passwordHash: await bcrypt.hash(password, 4) }
  const categories = [
    { _id: id(), title: 'Weddings', slug: 'weddings', coverImage: '/images/event-categories/weddings.webp', isPublished: true },
    { _id: id(), title: 'Corporate Events', slug: 'corporate-events', coverImage: '/images/event-categories/corporate-events.webp', isPublished: true },
  ]
  const events = [
    { _id: id(), title: 'Existing Wedding', slug: 'existing-wedding', categoryId: categories[0]._id, location: 'Colachel', isPublished: true, galleryImages: [] },
  ]
  const media = []
  const saved = []
  const patch = (model, methods) => {
    for (const [method, replacement] of Object.entries(methods)) {
      saved.push([model, method, model[method]])
      model[method] = replacement
    }
  }
  patch(Admin, {
    findOne: () => query(() => admin),
    findById: () => query(() => admin),
  })
  patch(AuditLog, { create: async () => ({}) })
  patch(Setting, { find: () => query(() => []) })
  for (const model of [MenuItem, Service, Content, CustomizationOption]) patch(model, { exists: async () => null, find: () => query(() => []) })
  patch(Event, {
    find: (filter) => query(() => categories.filter((row) => matches(row, filter))),
    findOne: (filter) => query(() => categories.find((row) => matches(row, filter))),
    findById: (value) => query(() => categories.find(({ _id }) => String(_id) === String(value))),
    countDocuments: async (filter) => categories.filter((row) => matches(row, filter)).length,
    exists: async (filter) => categories.find((row) => matches(row, filter)),
  })
  patch(EventItem, {
    find: (filter) => query(() => events.filter((row) => matches(row, filter))),
    findOne: (filter) => query(() => events.find((row) => matches(row, filter))),
    findById: (value) => query(() => events.find(({ _id }) => String(_id) === String(value))),
    findByIdAndUpdate: async (value, update) => {
      const row = events.find(({ _id }) => String(_id) === String(value))
      return row && Object.assign(row, update.$set)
    },
    countDocuments: async (filter) => events.filter((row) => matches(row, filter)).length,
    exists: async (filter) => events.find((row) => matches(row, filter)),
    distinct: async (field, filter) => events.filter((row) => matches(row, filter)).map((row) => row[field]),
    aggregate: async ([{ $match }]) => categories.map(({ _id }) => ({
      _id, count: events.filter((row) => matches(row, $match) && String(row.categoryId) === String(_id)).length,
    })),
    create: async (record) => {
      const row = { ...record, _id: id() }
      events.push(row)
      return row
    },
  })
  patch(Media, {
    create: async (record) => { const row = { ...record, _id: id() }; media.push(row); return row },
    find: (filter) => query(() => media.filter((row) => matches(row, filter))),
    exists: async (filter) => media.find((row) => matches(row, filter)),
  })
  const app = createApp(config, { logger: { info() {}, error() {} } })
  return {
    app, categories, events, media,
    cleanup: async () => {
      for (const [model, method, replacement] of saved) model[method] = replacement
      await fs.rm(scratch, { recursive: true, force: true })
    },
  }
}

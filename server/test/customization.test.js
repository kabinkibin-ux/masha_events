import assert from 'node:assert/strict'
import test from 'node:test'
import request from 'supertest'
import bcrypt from 'bcryptjs'
import { createApp } from '../src/app.js'
import { getConfig } from '../src/config/env.js'
import { Admin, AuditLog, Category, CustomizationOption, Enquiry, MealBundle, MenuItem, PricingPlan, Setting } from '../src/models/index.js'
import { calculateEventQuote, quoteFingerprint } from '../src/lib/eventPricing.js'
import { defaultPackages } from '../src/lib/defaultPackages.js'
import { validateCustomization } from '../src/lib/customization.js'

const config = getConfig({
  NODE_ENV: 'test',
  SESSION_SECRET: 'customization-test-secret-that-is-long-enough',
  MONGODB_URI: '',
})

function mockQuery(rows) {
  return { select() { return this }, sort() { return this }, lean: async () => rows }
}

test('admin package pricing exposes three fixed slots without removing legacy records', async (t) => {
  const password = 'test-password-for-official-packages'
  const passwordHash = await bcrypt.hash(password, 4)
  const admin = { _id: 'test-admin', email: 'packages@example.test', role: 'admin' }
  t.mock.method(Admin, 'findOne', () => ({ select: async () => ({ ...admin, passwordHash }) }))
  t.mock.method(Admin, 'findById', () => ({ select: () => ({ lean: async () => admin }) }))
  t.mock.method(AuditLog, 'create', async () => ({}))
  const defaultMeal = '000000000000000000000001'
  const otherMeal = '000000000000000000000002'
  t.mock.method(MealBundle, 'countDocuments', async () => 1)
  const records = [
    { _id: 'essential-id', slug: 'essential', name: 'Essential', isPublished: true, guestPaise: 10000 },
    { _id: 'signature-id', slug: 'signature-package', name: 'Signature', isPublished: true, eventPaise: 300000 },
    { _id: 'classic-id', slug: 'classic', name: 'Classic', isPublished: true },
    { _id: 'luxury-id', slug: 'luxury', name: 'Luxury', isPublished: true },
  ]
  t.mock.method(PricingPlan, 'find', () => mockQuery(records))
  const write = t.mock.method(PricingPlan, 'findOneAndUpdate', async ({ slug }, changes) => ({
    _id: 'saved-id', slug, ...changes.$setOnInsert, ...changes.$set,
  }))
  const app = createApp(config, { logger: { error() {}, info() {} } })
  const client = request.agent(app)
  const token = () => client.get('/api/auth/csrf').then(({ body }) => body.data.token)
  const loginToken = await token()
  await client.post('/api/auth/login').set('x-csrf-token', loginToken).send({ email: admin.email, password }).expect(200)
  const csrf = await token()
  const result = await client.get('/api/admin/official-packages').expect(200)
  assert.deepEqual(result.body.data.map(({ name }) => name), ['Essential', 'Signature', 'Grand Celebration'])
  assert.equal(result.body.data[1].eventPaise, 300000)
  await client.patch('/api/admin/official-packages/luxury').set('x-csrf-token', csrf).send({ guestPaise: 50000 }).expect(404)
  await client.patch('/api/admin/official-packages/signature').set('x-csrf-token', csrf)
    .send({ priceMethod: 'per-event', eventPaise: 400000, name: 'Another package' }).expect(200)
  assert.equal(write.mock.calls[0].arguments[0].slug, 'signature-package')
  assert.deepEqual(write.mock.calls[0].arguments[1].$set, { priceMethod: 'per-event', eventPaise: 400000 })
  await client.patch('/api/admin/official-packages/grand-celebration').set('x-csrf-token', csrf)
    .send({ priceMethod: 'combined', guestPaise: 20000, eventPaise: 400000 }).expect(200)
  assert.equal(write.mock.calls[1].arguments[1].$setOnInsert.inclusions.length, 10)
  await client.patch('/api/admin/official-packages/essential').set('x-csrf-token', csrf)
    .send({ eligibleBundleIds: [otherMeal], defaultBundleId: defaultMeal }).expect(422)
  await client.patch('/api/admin/official-packages/essential').set('x-csrf-token', csrf)
    .send({ eligibleBundleIds: [defaultMeal], defaultBundleId: defaultMeal, includedServiceIds: ['staff', 'dessert-counter'] }).expect(200)
  assert.deepEqual(write.mock.calls[2].arguments[1].$set, {
    eligibleBundleIds: [defaultMeal], defaultBundleId: defaultMeal, includedServiceIds: ['staff', 'dessert-counter'],
  })
  assert.equal(records.length, 4)
})

test('admin can download an enquiry PDF, while unauthenticated requests are rejected', async (t) => {
  const admin = { _id: 'pdf-admin', email: 'pdf@example.test', role: 'admin' }
  const password = 'test-password-for-enquiry-pdf'
  const passwordHash = await bcrypt.hash(password, 4)
  const id = '000000000000000000000001'
  t.mock.method(Admin, 'findOne', () => ({ select: async () => ({ ...admin, passwordHash }) }))
  t.mock.method(Admin, 'findById', () => ({ select: () => ({ lean: async () => admin }) }))
  t.mock.method(Enquiry, 'findById', (key) => mockQuery(key === id ? {
    _id: id, name: 'Test Customer', eventType: 'Wedding', guestCount: 100, requirements: 'Outdoor venue',
  } : null))
  const app = createApp(config, { logger: { error() {}, info() {} } })
  const endpoint = `/api/admin/enquiries/${id}/pdf`
  await request(app).get(endpoint).expect(401)

  const client = request.agent(app)
  const csrf = await client.get('/api/auth/csrf').expect(200)
  await client.post('/api/auth/login').set('x-csrf-token', csrf.body.data.token).send({ email: admin.email, password }).expect(200)
  const pdf = await client.get(endpoint).expect('Content-Type', /application\/pdf/)
    .expect('Content-Disposition', new RegExp(`attachment;.*event-enquiry-${id}\\.pdf`))
    .expect('Cache-Control', 'private, no-store').expect(200)
  assert.equal(pdf.body.subarray(0, 5).toString(), '%PDF-')
  await client.get('/api/admin/enquiries/000000000000000000000002/pdf').expect(404)
})

test('the existing catalogue and enquiry endpoints validate and save event customization', async (t) => {
  t.mock.method(MealBundle, 'find', () => mockQuery([
    { _id: 'veg', name: 'Vegetarian meal', dietary: 'vegetarian', dishIds: ['paneer'], pricePaise: 10000, isPublished: true, isAvailable: true },
    { _id: 'nonveg', name: 'Non-vegetarian meal', dietary: 'non-vegetarian', dishIds: ['chicken'], pricePaise: 15000, isPublished: true, isAvailable: true },
    { _id: 'disabled-meal', name: 'Disabled meal', dietary: 'vegetarian', dishIds: ['paneer'], pricePaise: 10000, isPublished: true, isAvailable: false },
    { _id: 'hidden-dish-meal', name: 'Hidden dish meal', dietary: 'vegetarian', dishIds: ['hidden'], pricePaise: 10000, isPublished: true, isAvailable: true },
  ]))
  t.mock.method(Setting, 'findOne', () => mockQuery(null))
  t.mock.method(Category, 'find', () => mockQuery([{ _id: 'starters', name: 'Starters' }]))
  t.mock.method(MenuItem, 'find', () => mockQuery([
    { _id: 'paneer', name: 'Paneer', slug: 'paneer', categoryId: 'starters', foodType: 'veg', isAvailable: true, isPublished: true },
    { _id: 'chicken', name: 'Chicken', slug: 'chicken', categoryId: 'starters', foodType: 'non-veg', isAvailable: true, isPublished: true },
    { _id: 'hidden', name: 'Hidden dish', slug: 'hidden', categoryId: 'starters', foodType: 'veg', isAvailable: false, isPublished: true },
  ]))
  t.mock.method(PricingPlan, 'find', () => mockQuery([
    { slug: 'signature', isPublished: false },
    { slug: 'essential', isPublished: true, eligibleBundleIds: ['nonveg'] },
    { slug: 'grand-celebration', isPublished: true, eligibleBundleIds: ['veg', 'nonveg', 'disabled-meal'], defaultBundleId: 'veg' },
  ]))
  t.mock.method(CustomizationOption, 'find', () => mockQuery([
    { _id: 'backup', name: 'Hidden dish', slug: 'hidden', section: 'food' },
    { _id: 'pulao', name: 'Premium Pulao', slug: 'pulao', section: 'food', dietary: 'vegetarian', menuScope: 'premium' },
    { _id: 'juice', section: 'additional', category: 'drinks-counter', name: 'Fresh juice' },
    { _id: 'buffet', section: 'catering', category: 'buffet', name: 'Premium station', isUpgrade: true },
  ]))
  const saved = t.mock.method(Enquiry, 'create', async (values) => {
    const document = new Enquiry(values)
    await document.validate()
    return document
  })
  const app = createApp(config, { logger: { error() {}, info() {} } })
  const client = request.agent(app)
  const catalogue = await client.get('/api/public/customization').expect(200)
  assert.deepEqual(catalogue.body.data.packageIds, ['essential', 'grand-celebration'])
  assert.equal(Object.hasOwn(catalogue.body.data, 'dishes'), false)
  assert.deepEqual(catalogue.body.data.bundles.map(({ id }) => id), ['veg', 'nonveg'])
  assert.deepEqual(catalogue.body.data.bundles[0].dishes.map(({ id }) => id), ['menu:paneer'])
  assert.deepEqual(catalogue.body.data.options.map(({ id }) => id), ['juice', 'buffet'])

  const csrf = await client.get('/api/auth/csrf').expect(200)
  const values = {
    name: 'Test Customer', phone: '+919876543210', email: 'customer@example.test', eventType: 'Wedding',
    eventDate: new Date(Date.now() + 86400000).toISOString().slice(0, 10), guestCount: 80, source: 'customization',
  }
  const plan = {
    eventTypeId: 'wedding', packageId: 'grand-celebration', location: 'City Hall', servingTime: '18:00',
    bundleId: 'veg', contactMethod: 'Email',
    choices: { 'drinks-counter': { enabled: true, optionIds: ['juice', 'juice'] } },
    included: [{ name: 'Forged inclusion' }], instructions: 'Call before the event.',
  }
  const submit = (customization) => client.post('/api/public/enquiries')
    .set('x-csrf-token', csrf.body.data.token).send({ ...values, customization })

  plan.quoteVersion = quoteFingerprint(calculateEventQuote({
    catalog: catalogue.body.data, plan: defaultPackages[2], guests: 80,
    bundle: catalogue.body.data.bundles[0], choices: plan.choices,
  }))
  await submit(plan).expect(201)
  const [record] = saved.mock.calls[0].arguments
  assert.equal(record.customization.packageName, 'Grand Celebration')
  assert.equal(record.customization.included.length, 10)
  assert.equal(record.customization.meal.id, 'veg')
  assert.equal(record.customization.meal.dishes.length, 1)
  assert.equal(record.customization.quotation.totals.meal, 0)
  assert.equal(Object.hasOwn(record.customization.quotation.totals, 'dish'), false)
  assert.deepEqual(record.customization.addOns, [])
  assert.deepEqual(record.customization.counters[0].items, [{ id: 'juice', name: 'Fresh juice' }])
  assert.equal(record.customization.counters[0].included, true)

  await submit({ ...plan, packageId: 'signature' }).expect(422)
  await submit({ ...plan, packageId: 'essential' }).expect(422)
  await submit({ ...plan, bundleId: 'disabled-meal' }).expect(422)
  await submit({ ...plan, bundleId: '' }).expect(422)
  await submit({ ...plan, mealMode: 'custom' }).expect(422)
  await submit({ ...plan, dishIds: ['menu:chicken'] }).expect(422)
  await submit({ ...plan, choices: { buffet: { enabled: true, optionIds: ['buffet'] } } }).expect(422)
  const bundles = catalogue.body.data.bundles
  const multiMealPlan = { ...plan, bundleId: undefined, bundleIds: bundles.map(({ id }) => id) }
  multiMealPlan.quoteVersion = quoteFingerprint(calculateEventQuote({
    catalog: catalogue.body.data, plan: defaultPackages[2], guests: 80, bundles, choices: plan.choices,
  }))
  await submit(multiMealPlan).expect(201)
  const [multiMealRecord] = saved.mock.calls[1].arguments
  assert.deepEqual(multiMealRecord.customization.meals.map(({ id }) => id), ['veg', 'nonveg'])
  assert.equal(multiMealRecord.customization.quotation.totals.meal, 1200000)
  await submit({ ...multiMealPlan, packageId: 'essential' }).expect(422)
  assert.equal(saved.mock.callCount(), 2)
})

test('buffet tiers and counters follow the chosen package without adding services twice', () => {
  const plan = {
    eventTypeId: 'wedding', location: 'City Hall', servingTime: '18:00', bundleId: 'meal',
    contactMethod: 'Phone', choices: { buffet: { enabled: true, optionIds: [], tier: 'Premium' } },
  }
  const packageIds = ['essential', 'signature', 'grand-celebration']
  const catalog = {
    packageIds, options: [], bundles: [{ id: 'meal', dietary: 'vegetarian', dishes: [], pricePaise: 10000 }],
    packagePricing: Object.fromEntries(packageIds.map((id) => [id, { eligibleBundleIds: ['meal'] }])),
  }
  const validate = (packageId) => validateCustomization({ ...plan, packageId }, { guestCount: 80 }, catalog)

  assert.equal(validate('essential').included.length, 3)
  assert.equal(validate('essential').addOns[0].level, 'Premium')
  assert.equal(validate('signature').included.find(({ id }) => id === 'buffet').level, 'Standard')
  assert.equal(validate('signature').upgrades[0].level, 'Premium')
  assert.deepEqual(validate('signature').addOns, [])
  assert.throws(() => validate('grand-celebration'), /available buffet setup/)
  assert.deepEqual(validate('build-your-own').included, [])
  assert.equal(validate('build-your-own').addOns[0].id, 'buffet')
})

test('estimates keep fixed charges fixed and apply one meal allowance and upgrade differences', () => {
  const bundled = { id: 'menu:rice', name: 'Rice', pricePaise: 24000 }
  const bundle = { id: 'meal', name: 'Traditional meal', pricePaise: 30000, dishes: [bundled] }
  const options = [
    { id: 'stage', group: 'decoration', name: 'Stage', unit: 'per-event', pricePaise: 100000, upgradePaise: 30000, isUpgrade: true },
    { id: 'staff', group: 'staff', name: 'Service staff', unit: 'per-staff', pricePaise: 40000 },
    { id: 'counter', group: 'drinks-counter', name: 'Juice station', unit: 'per-counter', pricePaise: 25000 },
  ]
  const catalog = {
    bundles: [bundle], options,
    charges: { feePaise: 20000, taxBasisPoints: 500 },
    packagePricing: {
      essential: { method: 'combined', guestPaise: 50000, eventPaise: 250000, mealAllowancePaise: 20000 },
      signature: { method: 'per-event', eventPaise: 8000000, defaultBundleId: 'meal' },
    },
  }
  const choices = {
    decoration: { enabled: true, optionIds: ['stage'] },
    staff: { enabled: true, optionIds: ['staff'], quantities: { staff: 3 } },
    'drinks-counter': { enabled: true, optionIds: ['counter', 'counter'], quantities: { counter: 2 } },
  }
  const estimate = (plan, guests) => calculateEventQuote({ catalog, plan, guests, bundle, choices })
  const essential = estimate(defaultPackages[0], 100)
  assert.deepEqual(essential.totals, { package: 5250000, meal: 1000000, service: 100000, counter: 50000, fees: 20000, tax: 321000 })
  assert.equal(essential.totalPaise, 6741000)
  assert.equal(essential.perGuestPaise, 67410)
  const doubleGuests = estimate(defaultPackages[0], 200)
  assert.equal(doubleGuests.totals.package, 10250000)
  assert.equal(doubleGuests.totals.meal, 2000000)
  assert.equal(doubleGuests.totals.service, essential.totals.service)
  assert.equal(doubleGuests.totals.counter, essential.totals.counter)
  const signature = estimate(defaultPackages[1], 100)
  assert.equal(signature.totals.meal, 0)
  assert.equal(signature.totals.service, 30000)
  const grand = estimate(defaultPackages[2], 100)
  assert.equal(grand.totals.service, 0)
  assert.equal(grand.totals.counter, 0)
  assert.notEqual(quoteFingerprint(essential), quoteFingerprint(doubleGuests))
})

test('enquiry submission rejects stale prices and saves the server snapshot after reconfirmation', async (t) => {
  const category = { _id: 'meals', name: 'Meals' }
  const rice = { _id: 'rice', name: 'Rice', slug: 'rice', categoryId: 'meals', foodType: 'veg', isAvailable: true, isPublished: true }
  let pricePaise = 30000
  t.mock.method(Category, 'find', () => mockQuery([category]))
  t.mock.method(MenuItem, 'find', () => mockQuery([rice]))
  t.mock.method(CustomizationOption, 'find', () => mockQuery([]))
  t.mock.method(MealBundle, 'find', () => mockQuery([{
    _id: 'meal', name: 'Traditional Meals', dishIds: ['rice'], pricePaise, dietary: 'vegetarian', minimumGuests: 25, isPublished: true, isAvailable: true,
  }]))
  t.mock.method(PricingPlan, 'find', () => mockQuery([{
    slug: 'essential', isPublished: true, priceMethod: 'per-guest', guestPaise: 50000, mealAllowancePaise: 20000, eligibleBundleIds: ['meal'],
  }]))
  t.mock.method(Setting, 'findOne', () => mockQuery({ value: { taxBasisPoints: 500, feePaise: 0 } }))
  const saved = t.mock.method(Enquiry, 'create', async (values) => new Enquiry(values))
  const app = createApp(config, { logger: { error() {}, info() {} } })
  const client = request.agent(app)
  const csrf = await client.get('/api/auth/csrf').expect(200)
  const catalog = (await client.get('/api/public/customization').expect(200)).body.data
  assert.equal((await client.get('/api/public/meal-bundles').expect(200)).body.data[0].dishes[0].id, 'menu:rice')
  const estimate = calculateEventQuote({
    catalog, plan: defaultPackages[0], guests: 50, bundle: catalog.bundles[0], choices: {},
  })
  const enquiry = {
    name: 'Test Customer', phone: '+919876543210', eventType: 'Wedding', guestCount: 50, source: 'customization',
    eventDate: new Date(Date.now() + 86400000).toISOString().slice(0, 10),
    customization: {
      eventTypeId: 'wedding', packageId: 'essential', location: 'City Hall', servingTime: '18:00', contactMethod: 'Phone',
      bundleId: 'meal', choices: {},
      quoteVersion: quoteFingerprint(estimate), quotation: { totalPaise: 1 },
    },
  }
  const send = (body) => client.post('/api/public/enquiries').set('x-csrf-token', csrf.body.data.token).send(body)
  await send({ ...enquiry, guestCount: 24 }).expect(422)
  pricePaise = 35000
  const rejected = await send(enquiry).expect(409)
  assert.equal(saved.mock.callCount(), 0)
  const revised = rejected.body.error.details.quotation
  assert.equal(revised.totals.meal, 750000)
  enquiry.customization.quoteVersion = quoteFingerprint(revised)
  await send(enquiry).expect(201)
  const [record] = saved.mock.calls[0].arguments
  assert.equal(record.customization.quotation.totalPaise, 3412500)
  assert.equal(record.customization.meal.dishes[0].name, 'Rice')
})

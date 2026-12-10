import assert from 'node:assert/strict'
import test from 'node:test'
import request from 'supertest'
import { createApp } from '../src/app.js'
import { getConfig } from '../src/config/env.js'
import { Category, CustomizationOption, MealBundle, MenuItem, PricingPlan, Setting } from '../src/models/index.js'
import { validateResourceInput } from '../src/lib/validation.js'
import { mealBundleSeeds, seedMealBundles } from '../src/lib/seedMealBundles.js'
import { calculateEventQuote, getMealBundle, getPackageBundles } from '../src/lib/eventPricing.js'
import { defaultPackages } from '../src/lib/defaultPackages.js'
import { validateCustomization } from '../src/lib/customization.js'

test('the nine specified meal bundles are defined with four vegetarian and five non-vegetarian bundles', () => {
  assert.equal(mealBundleSeeds.length, 9)
  assert.equal(mealBundleSeeds.filter(({ dietary }) => dietary === 'vegetarian').length, 4)
  assert.equal(mealBundleSeeds.filter(({ dietary }) => dietary === 'non-vegetarian').length, 5)
  assert.equal(new Set(mealBundleSeeds.map(({ slug }) => slug)).size, 9)
  for (const seed of mealBundleSeeds) {
    assert.ok(seed.name && seed.slug && seed.description && seed.image, seed.slug)
    assert.ok(seed.dishes.length >= 6, seed.slug)
    assert.equal(new Set(seed.dishes).size, seed.dishes.length, seed.slug)
  }
})

test('seeding is idempotent by slug and never overwrites an administrator price', async () => {
  const bundles = new Map()
  const plans = new Map()
  const chain = (value) => ({ select() { return this }, sort() { return this }, lean: async () => value })
  const MealBundle = {
    findOne: ({ slug }) => chain(bundles.get(slug) ?? null),
    create: async (doc) => { const record = { _id: `id-${doc.slug}`, ...doc }; bundles.set(doc.slug, record); return record },
    updateOne: async ({ _id }, { $set }) => {
      const record = [...bundles.values()].find((item) => item._id === _id)
      Object.assign(record, $set)
    },
  }
  const MenuItem = { find: () => chain([{ _id: 'menu-chicken-biryani', name: 'Chicken Biryani', foodType: 'non-veg' }]) }
  const PricingPlan = {
    find: () => chain([...plans.values()]),
    create: async (doc) => { const record = { _id: `plan-${doc.slug}`, ...doc }; plans.set(doc.slug, record); return record },
    updateOne: async ({ _id }, { $set }) => {
      const record = [...plans.values()].find((item) => item._id === _id)
      Object.assign(record, $set)
    },
  }

  await seedMealBundles({ MealBundle, MenuItem, PricingPlan })
  assert.equal(bundles.size, 9)
  assert.equal(plans.size, 3)
  assert.deepEqual([...bundles.values()].find(({ slug }) => slug === 'classic-chicken-feast').dishIds, ['menu-chicken-biryani'])
  for (const plan of plans.values()) assert.equal(plan.eligibleBundleIds.length, 9)

  const priced = bundles.get('classic-chicken-feast')
  priced.pricePaise = 45000
  priced.name = 'Admin Renamed Feast'
  await seedMealBundles({ MealBundle, MenuItem, PricingPlan })
  assert.equal(bundles.size, 9)
  assert.equal(bundles.get('classic-chicken-feast').pricePaise, 45000)
  assert.equal(bundles.get('classic-chicken-feast').name, 'Admin Renamed Feast')
})

test('unpriced bundles appear as pending and priced bundles apply only the allowance difference', () => {
  const unpriced = mealBundleSeeds[0]
  const catalog = {
    bundles: [
      { id: 'unpriced', slug: unpriced.slug, name: unpriced.name, dietary: 'vegetarian', pricePaise: null, dishes: [{ id: 'd1', name: 'Sambar', dietary: 'vegetarian' }] },
      { id: 'priced', slug: 'royal-kerala-sadya', name: 'Royal Kerala Sadya', dietary: 'vegetarian', pricePaise: 30000, dishes: [{ id: 'd2', name: 'Avial', dietary: 'vegetarian' }] },
    ],
    packagePricing: {
      essential: { method: 'per-guest', guestPaise: 50000, mealAllowancePaise: 20000, eligibleBundleIds: ['unpriced', 'priced'], defaultBundleId: 'unpriced' },
    },
    options: [], charges: {},
  }
  assert.deepEqual(getPackageBundles(catalog, 'essential').map(({ id }) => id), ['unpriced', 'priced'])
  assert.equal(getMealBundle(catalog, 'essential', '', 100).id, 'unpriced')
  const priced = getMealBundle(catalog, 'essential', 'priced', 100)
  assert.equal(priced.id, 'priced')

  const quote = calculateEventQuote({ catalog, plan: defaultPackages[0], guests: 100, bundle: priced, choices: {} })
  assert.equal(quote.totals.meal, 1000000)
  assert.equal(quote.lines.filter(({ id }) => id === 'bundle:priced').length, 1)
  const doubled = calculateEventQuote({ catalog, plan: defaultPackages[0], guests: 200, bundle: priced, choices: {} })
  assert.equal(doubled.totals.meal, 2000000)
})

test('enquiry validation accepts available bundles with or without pricing and rejects unavailable bundles', () => {
  const catalog = {
    packageIds: ['essential'],
    bundles: [
      { id: 'unpriced', name: 'Unpriced', dietary: 'vegetarian', pricePaise: null, dishes: [{ id: 'd1', name: 'Sambar', dietary: 'vegetarian' }] },
      { id: 'priced', name: 'Priced', dietary: 'non-vegetarian', pricePaise: 30000, dishes: [{ id: 'd2', name: 'Chicken biryani', dietary: 'non-vegetarian' }] },
    ],
    packagePricing: { essential: { eligibleBundleIds: ['unpriced', 'priced'], mealAllowancePaise: 0 } },
    options: [], charges: {},
  }
  const base = {
    eventTypeId: 'wedding', packageId: 'essential', location: 'City Hall', servingTime: '18:00',
    contactMethod: 'Phone', choices: {},
  }
  const pending = validateCustomization({ ...base, bundleId: 'unpriced' }, { guestCount: 50 }, catalog)
  assert.equal(pending.meal.id, 'unpriced')
  assert.deepEqual(pending.quotation.pending, [
    { id: 'package', name: 'Essential', category: 'package' },
    { id: 'bundle:unpriced', name: 'Unpriced', category: 'meal' },
  ])
  assert.equal(pending.quotation.totals.meal, 0)
  assert.throws(() => validateCustomization({ ...base, bundleId: 'missing' }, { guestCount: 50 }, catalog), /meal bundle is unavailable/)
  const saved = validateCustomization({ ...base, bundleId: 'priced' }, { guestCount: 50 }, catalog)
  assert.equal(saved.meal.id, 'priced')
  assert.equal(saved.meal.dishes[0].name, 'Chicken biryani')
  assert.equal(saved.quotation.totals.meal, 1500000)
})

test('public meal bundle and customization endpoints serve the same nine database bundles', async (t) => {
  const config = getConfig({
    NODE_ENV: 'test',
    SESSION_SECRET: 'meal-bundles-test-secret-that-is-long-enough',
    MONGODB_URI: '',
  })
  const mockQuery = (rows) => ({ select() { return this }, sort() { return this }, lean: async () => rows })
  const records = mealBundleSeeds.map((seed) => ({
    _id: `id-${seed.slug}`, slug: seed.slug, name: seed.name, description: seed.description,
    image: seed.image, dietary: seed.dietary, dishIds: [], dishNames: seed.dishes,
    pricePaise: null, minimumGuests: 1, isAvailable: true, isPublished: true,
  }))
  records[1].pricePaise = 49_000
  t.mock.method(MealBundle, 'find', () => mockQuery(records))
  t.mock.method(Setting, 'findOne', () => mockQuery(null))
  t.mock.method(Category, 'find', () => mockQuery([{ _id: 'veg-cat', name: 'Veg' }]))
  t.mock.method(MenuItem, 'find', () => mockQuery([]))
  t.mock.method(CustomizationOption, 'find', () => mockQuery([]))
  t.mock.method(PricingPlan, 'find', () => mockQuery([{
    slug: 'essential', isPublished: true,
    eligibleBundleIds: records.map(({ _id }) => _id), defaultBundleId: records[0]._id,
  }]))

  const app = createApp(config, { logger: { error() {}, info() {} } })
  const bundles = await request(app).get('/api/public/meal-bundles').expect(200)
  assert.equal(bundles.body.data.length, 9)
  assert.equal(bundles.body.data.filter(({ dietary }) => dietary === 'vegetarian').length, 4)
  assert.equal(bundles.body.data.filter(({ dietary }) => dietary === 'non-vegetarian').length, 5)
  assert.deepEqual(
    bundles.body.data[0].dishes.map(({ name }) => name),
    mealBundleSeeds[0].dishes,
  )
  assert.equal(bundles.body.data[0].pricePaise, 35_000)
  assert.equal(bundles.body.data[1].pricePaise, 49_000)
  assert.ok(bundles.body.data.every(({ pricePaise }) => pricePaise > 0))

  const catalog = await request(app).get('/api/public/customization').expect(200)
  assert.deepEqual(
    catalog.body.data.bundles.map(({ id }) => id),
    bundles.body.data.map(({ id }) => id),
  )
  const data = catalog.body.data
  const quote = calculateEventQuote({
    catalog: data, plan: defaultPackages[0], guests: 100, bundle: data.bundles[1],
    choices: { 'popcorn-counter': { enabled: true, optionIds: [] } },
  })
  assert.equal(quote.totals.package, 5_000_000)
  assert.equal(quote.totals.meal, 1_400_000)
  assert.equal(quote.totals.counter, 180_000)
  assert.deepEqual(quote.pending, [])
})

test('admin meal bundle input accepts dish names with a pending price and rejects an empty dish list', () => {
  const validObjectId = '000000000000000000000001'
  const output = validateResourceInput('MealBundle', {
    name: 'Test Feast', slug: 'test-feast', description: 'Test', image: '/images/menu/biryani.jpg',
    dietary: 'vegetarian', dishNames: ['Sambar', ' Rasam '], pricePaise: null,
  })
  assert.deepEqual(output.dishNames, ['Sambar', 'Rasam'])
  assert.equal(output.pricePaise, null)
  assert.throws(() => validateResourceInput('MealBundle', {
    name: 'Empty', slug: 'empty', dietary: 'vegetarian', dishNames: [], dishIds: [],
  }), /Select existing dishes/)
  const referenced = validateResourceInput('MealBundle', {
    name: 'Referenced', slug: 'referenced', dietary: 'non-vegetarian', dishIds: [validObjectId], pricePaise: 10000,
  })
  assert.deepEqual(referenced.dishIds, [validObjectId])
})

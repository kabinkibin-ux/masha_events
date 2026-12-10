import { Category, CustomizationOption, MealBundle, MenuItem, PricingPlan, Setting } from '../models/index.js'
import { configurePackage, defaultPackages, findPackageRecord } from './defaultPackages.js'
import { buffetTiers, buildYourOwn, describeSelections, eventTypes, optionGroups, resolveOptionGroup, serviceGroups } from './customizationRules.js'
import { HttpError } from './errors.js'
import { calculateEventQuote, getMealBundle, maxQuantity, validPaise } from './eventPricing.js'
import { demoGroupRates, demoGuestPrices, demoMealPrices } from './demoPricing.js'

export async function loadCustomizationCatalog() {
  const [records, categories, menu, packages, bundleRecords, chargeSetting] = await Promise.all([
    CustomizationOption.find({ isPublished: true, isAvailable: true }).sort({ displayOrder: 1, name: 1 }).lean(),
    Category.find({ isPublished: true }).select('name').lean(),
    MenuItem.find({ isPublished: true, isAvailable: true }).select('name categoryId foodType isPublished isAvailable').lean(),
    PricingPlan.find({}).select('name slug isPublished priceMethod guestPaise eventPaise mealAllowancePaise defaultBundleId eligibleBundleIds includedServiceIds minimumGuests').lean(),
    MealBundle.find({}).sort({ displayOrder: 1, name: 1 }).lean(),
    Setting.findOne({ key: 'quotation.charges' }).lean(),
  ])

  const publishedCategoryIds = new Set(categories.map((item) => String(item._id)))
  const dishIndex = new Map(menu.filter((item) => item.isPublished && item.isAvailable
    && publishedCategoryIds.has(String(item.categoryId))).map((item) => [
    String(item._id), {
      id: `menu:${item._id}`,
      name: item.name,
      dietary: item.foodType === 'non-veg' ? 'non-vegetarian'
        : ['veg', 'vegan'].includes(item.foodType) ? 'vegetarian' : 'unknown',
    },
  ]))

  const { groupPrices = {}, ...charges } = chargeSetting?.value || {}
  const groupRates = Object.fromEntries(Object.entries(demoGroupRates).map(([id, rate]) => {
    const pricePaise = groupPrices[id]
    if (!validPaise(pricePaise)) return [id, rate]
    return [id, { ...rate, pricePaise, ...(rate.premiumPaise === undefined ? {} : {
      premiumPaise: pricePaise + rate.premiumPaise - rate.pricePaise,
    }) }]
  }))
  const options = records.filter(({ section }) => section === 'catering' || section === 'additional')
    .map((record) => {
      const group = resolveOptionGroup(record)
      const demoRate = groupRates[group]
      const hasPrice = validPaise(record.eventPricePaise)
      const hasUpgradePrice = validPaise(record.upgradePaise)
      return {
        id: String(record._id),
        group,
        name: record.name,
        image: record.image || '',
        description: record.description || '',
        unit: (hasPrice || hasUpgradePrice ? record.eventPriceUnit : demoRate?.unit) || 'per-event',
        pricePaise: hasPrice ? record.eventPricePaise : demoRate?.pricePaise,
        upgradePaise: hasUpgradePrice ? record.upgradePaise : demoRate && Math.round(demoRate.pricePaise / 2),
        isUpgrade: record.isUpgrade === true && serviceGroups.some(({ id }) => id === group),
      }
    })
    .filter((item) => optionGroups.some(({ id }) => id === item.group))

  const recordsByPackage = defaultPackages.map(({ slug }) => [
    slug, findPackageRecord(packages, slug),
  ])
  const packageIds = recordsByPackage.filter(([, record]) => !record || record.isPublished === true).map(([slug]) => slug)
  const packagePlans = defaultPackages.map((plan, index) => configurePackage(plan, recordsByPackage[index][1]))
  const bundlePrices = new Map(bundleRecords.filter(({ pricePaise }) => validPaise(pricePaise))
    .map(({ _id, pricePaise }) => [String(_id), pricePaise]))
  const packagePricing = Object.fromEntries(recordsByPackage.filter(([, record]) => record?.isPublished).map(([slug, record]) => [slug, {
    method: record.priceMethod || 'per-guest',
    guestPaise: validPaise(record.guestPaise) ? record.guestPaise : demoGuestPrices[slug],
    eventPaise: record.eventPaise,
    mealAllowancePaise: record.mealAllowancePaise, defaultBundleId: record.defaultBundleId,
    eligibleBundleIds: record.eligibleBundleIds,
    defaultBundlePaise: bundlePrices.get(record.defaultBundleId),
    minimumGuests: record.minimumGuests,
  }]))
  const bundles = bundleRecords.filter((record) => record.isPublished && record.isAvailable).flatMap((record) => {
    const included = (record.dishIds || []).map((id) => dishIndex.get(String(id)))
    const pricePaise = validPaise(record.pricePaise) ? record.pricePaise
      : (Object.hasOwn(demoMealPrices, record.slug) ? demoMealPrices[record.slug] : record.dietary === 'vegetarian' ? 35_000 : 50_000)
    if (Array.isArray(record.dishNames) && record.dishNames.length) {
      const refByName = new Map(included.filter(Boolean).map((dish) => [dish.name.toLowerCase(), dish]))
      return [{
        id: String(record._id), slug: record.slug, name: record.name, description: record.description, image: record.image,
        dietary: record.dietary, pricePaise, minimumGuests: record.minimumGuests || 1,
        dishes: record.dishNames.map((name, index) => {
          const ref = refByName.get(String(name).trim().toLowerCase())
          return { id: `bundle:${record._id}:${index}`, name, dietary: ref?.dietary || record.dietary }
        }),
      }]
    }
    if (!included.length || included.some((dish) => !dish || dish.dietary === 'unknown')
      || (record.dietary === 'vegetarian' && included.some((dish) => dish.dietary !== 'vegetarian'))
      || (record.dietary === 'non-vegetarian' && !included.some((dish) => dish.dietary === 'non-vegetarian'))) return []
    return [{
      id: String(record._id), slug: record.slug, name: record.name, description: record.description, image: record.image,
      dietary: record.dietary, pricePaise, minimumGuests: record.minimumGuests || 1,
      dishes: included.map(({ id, name, dietary }) => ({ id, name, dietary })),
    }]
  })
  for (const slug of packageIds) {
    packagePricing[slug] ??= { method: 'per-guest', guestPaise: demoGuestPrices[slug], eligibleBundleIds: bundles.map(({ id }) => id) }
  }
  return { options, packageIds, packagePlans, packagePricing, bundles, groupRates, charges, records }
}

function invalid(message) {
  throw new HttpError(422, message, 'validation_error')
}

function selectedItems(ids, catalog) {
  if (!Array.isArray(ids) || ids.some((id) => typeof id !== 'string')) invalid('Invalid selection list.')
  const index = new Map(catalog.map((item) => [item.id, item]))
  return [...new Set(ids)].map((id) => {
    const item = index.get(id)
    if (!item) invalid('A selection is no longer available. Review your event and try again.')
    return item
  })
}

export function validateCustomization(input, enquiry, catalog) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) invalid('A customization plan is required.')
  const plan = input.packageId === buildYourOwn.slug ? buildYourOwn
    : (catalog.packagePlans || defaultPackages).find(({ slug }) => slug === input.packageId && catalog.packageIds.includes(slug))
  if (!plan) invalid('Choose an available package.')
  const rates = catalog.packagePricing?.[plan.slug]
  if (rates?.minimumGuests > enquiry.guestCount) invalid(`This package requires at least ${rates.minimumGuests} guests.`)
  const eventType = eventTypes.find(({ id }) => id === input.eventTypeId)
  if (!eventType) invalid('Choose a valid event type.')
  const text = (value, max) => typeof value === 'string' ? value.trim().slice(0, max) : ''
  const location = text(input.location, 180)
  if (location.length < 2 || typeof input.servingTime !== 'string' || !/^([01]\d|2[0-3]):[0-5]\d$/.test(input.servingTime)) {
    invalid('Enter an event location and a valid serving time.')
  }

  if ((input.mealMode !== undefined && input.mealMode !== 'bundle')
    || (input.dishIds !== undefined && (!Array.isArray(input.dishIds) || input.dishIds.length))) {
    invalid('Choose meal bundles for your enquiry.')
  }
  const bundleIds = input.bundleIds === undefined ? [input.bundleId] : input.bundleIds
  if (!Array.isArray(bundleIds) || !bundleIds.length || bundleIds.some((id) => typeof id !== 'string' || !id)) {
    invalid('Select at least one eligible meal bundle.')
  }
  const bundles = [...new Set(bundleIds)].map((id) => getMealBundle(catalog, plan.slug, id, enquiry.guestCount))
  if (bundles.some((bundle) => !bundle)) invalid('A meal bundle is unavailable for this package or guest count.')
  const contactMethod = input.contactMethod
  if (!['Phone', 'Email', 'WhatsApp'].includes(contactMethod) || (contactMethod === 'Email' && !enquiry.email)) {
    invalid('Choose a preferred contact method and provide the corresponding details.')
  }
  const choices = {}
  if (!input.choices || typeof input.choices !== 'object' || Array.isArray(input.choices)) invalid('Invalid service selections.')
  for (const [id, choice] of Object.entries(input.choices)) {
    if (!optionGroups.some((group) => group.id === id) || typeof choice?.enabled !== 'boolean') invalid('Invalid service selection.')
    const items = selectedItems(choice.optionIds, catalog.options.filter((option) => option.group === id))
    if (!plan.levels[id] && !choice.enabled && items.length) invalid('Select a service before choosing its options.')
    if (plan.levels[id] === 'Premium' && items.some((option) => option.isUpgrade)) invalid('A premium service is already included.')
    if (choice.tier && (id !== 'buffet' || !buffetTiers.includes(choice.tier) || plan.levels.buffet === 'Premium'
        || (!plan.levels.buffet && !choice.enabled))) invalid('Choose an available buffet setup.')
    const quantities = {}
    if (choice.quantities !== undefined) {
      if (!choice.quantities || typeof choice.quantities !== 'object' || Array.isArray(choice.quantities)) invalid('Invalid service quantities.')
      for (const [itemId, quantity] of Object.entries(choice.quantities)) {
        const item = items.find((option) => itemId === option.id)
        if (!item || !['per-counter', 'per-staff', 'per-unit'].includes(item.unit)
            || !Number.isInteger(quantity) || quantity < 1 || quantity > maxQuantity) invalid('Enter a valid quantity for the selected service.')
        quantities[itemId] = quantity
      }
    }
    choices[id] = { enabled: choice.enabled, optionIds: items.map((item) => item.id), tier: choice.tier || undefined, quantities }
  }
  const selections = describeSelections(plan, choices, catalog.options)
  if (plan.menu) selections.included.unshift({ id: 'food', name: plan.menu, level: 'Included', items: [] })
  const quotation = calculateEventQuote({ catalog, plan, guests: enquiry.guestCount, bundles, choices })
  if (quotation.overflow) invalid('The selection exceeds the supported estimate range.')

  return {
    eventTypeId: eventType.id,
    packageId: plan.slug,
    packageName: plan.name,
    location,
    servingTime: input.servingTime,
    contactMethod,
    foodPreference: bundles.every(({ dietary }) => dietary === bundles[0].dietary) ? bundles[0].dietary : 'both',
    meals: bundles.map(({ id, name, dishes }) => ({ id, name, dishes })),
    ...(bundles.length === 1 && { meal: { id: bundles[0].id, name: bundles[0].name, dishes: bundles[0].dishes } }),
    quotation,
    ...selections,
    staffNotes: text(input.staffNotes, 1000),
    serviceNotes: text(input.serviceNotes, 1000),
    counterNotes: text(input.counterNotes, 1000),
    eventNotes: text(input.eventNotes, 1000),
    instructions: text(input.instructions, 1000),
  }
}

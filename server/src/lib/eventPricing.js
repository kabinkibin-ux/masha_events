import { buildYourOwn, optionGroups } from './customizationRules.js'

export const priceUnits = {
  'per-guest': 'per guest', 'per-event': 'per event', 'per-counter': 'per counter',
  'per-staff': 'per staff member', 'per-unit': 'per unit',
}
export const maxQuantity = 1000
export const maxPricePaise = 1000000000
export const validPaise = (value) => Number.isInteger(value) && value >= 0 && value <= maxPricePaise
export const formatPaise = (value) => new Intl.NumberFormat('en-IN', {
  style: 'currency', currency: 'INR', maximumFractionDigits: 2,
  minimumFractionDigits: value % 100 ? 2 : 0,
}).format(value / 100)

export function packagePriceParts({ method, priceMethod = method, guestPaise, eventPaise } = {}) {
  return [
    ['per-guest', 'combined'].includes(priceMethod) && validPaise(guestPaise) && `${formatPaise(guestPaise)} per guest`,
    ['per-event', 'combined'].includes(priceMethod) && validPaise(eventPaise) && `${formatPaise(eventPaise)} per event`,
  ].filter(Boolean)
}

export function bundleCompatible(bundle, guests) {
  return guests >= (bundle.minimumGuests || 1)
}

export function getPackageBundles(catalog, packageId) {
  const bundles = catalog.bundles || []
  if (packageId === buildYourOwn.slug) return bundles
  const rates = catalog.packagePricing?.[packageId]
  const eligibleIds = rates?.eligibleBundleIds ?? (rates?.defaultBundleId ? [rates.defaultBundleId] : [])
  return bundles.filter((bundle) => eligibleIds.includes(bundle.id))
}

export function getMealBundle(catalog, packageId, bundleId, guests) {
  const id = bundleId || catalog.packagePricing?.[packageId]?.defaultBundleId
  return getPackageBundles(catalog, packageId).find((bundle) => bundle.id === id
    && bundleCompatible(bundle, guests))
}

export function mealAllowancePerGuest(catalog, packageId) {
  const rates = catalog.packagePricing?.[packageId] || {}
  if (validPaise(rates.mealAllowancePaise)) return rates.mealAllowancePaise
  const defaultBundle = (catalog.bundles || []).find((item) => item.id === rates.defaultBundleId)
  return rates.defaultBundlePaise ?? defaultBundle?.pricePaise ?? 0
}

export function calculateEventQuote({ catalog, plan, guests, bundle, bundles = bundle ? [bundle] : [], choices }) {
  const count = Number.isInteger(guests) && guests > 0 && guests <= 100000 ? guests : 0
  const settings = catalog.charges || {}
  const rates = catalog.packagePricing?.[plan?.slug] || {}
  const lines = []
  const pending = []
  const totals = { package: 0, meal: 0, service: 0, counter: 0, fees: 0, tax: 0 }
  const add = (id, name, category, unit, pricePaise, quantity, creditPaise = 0) => {
    if (!validPaise(pricePaise)) {
      pending.push({ id, name, category })
      return
    }
    const totalPaise = Math.max(0, pricePaise * quantity - creditPaise)
    totals[category] += totalPaise
    lines.push({ id, name, category, unit, pricePaise, quantity, creditPaise, totalPaise })
  }

  if (plan && plan.slug !== 'build-your-own') {
    const perGuest = ['per-guest', 'combined'].includes(rates.method)
    const fixed = ['per-event', 'combined'].includes(rates.method)
    if (perGuest) add('package-guest', plan.name, 'package', 'per-guest', rates.guestPaise, count)
    if (fixed) add('package-event', plan.name, 'package', 'per-event', rates.eventPaise, 1)
    if (!perGuest && !fixed) pending.push({ id: 'package', name: plan.name, category: 'package' })
  }

  let allowance = mealAllowancePerGuest(catalog, plan?.slug) * count
  for (const bundle of bundles) {
    const credit = validPaise(bundle.pricePaise) ? Math.min(allowance, bundle.pricePaise * count) : 0
    add(`bundle:${bundle.id}`, bundle.name, 'meal', 'per-guest', bundle.pricePaise, count, credit)
    allowance -= credit
  }

  for (const group of Object.keys(choices).sort()) {
    const choice = choices[group]
    const level = plan?.levels[group]
    if (!level && !choice.enabled) continue
    const type = group.endsWith('-counter') ? 'counter' : 'service'
    const options = catalog.options.filter((item) => item.group === group && choice.optionIds.includes(item.id))
      .sort((a, b) => a.id.localeCompare(b.id))
    let charged = false
    for (const item of options) {
      if (level && !item.isUpgrade) continue
      if (level === 'Premium' && item.isUpgrade) continue
      const unit = item.unit || 'per-event'
      const quantity = unit === 'per-guest' ? count : unit === 'per-event' ? 1 : choice.quantities?.[item.id] ?? 1
      const safeQuantity = Number.isInteger(quantity) && quantity >= 0 && quantity <= (unit === 'per-guest' ? 100000 : maxQuantity) ? quantity : 0
      add(item.id, item.name, type, unit, level ? item.upgradePaise : item.pricePaise, safeQuantity)
      charged = true
    }
    if (!charged && (!level || (level === 'Standard' && choice.tier === 'Premium'))) {
      const name = optionGroups.find(({ id }) => id === group)?.name || group
      const rate = catalog.groupRates?.[group]
      const price = choice.tier === 'Premium' && rate?.premiumPaise !== undefined
        ? rate.premiumPaise - (level === 'Standard' ? rate.pricePaise : 0)
        : rate?.pricePaise
      add(group, choice.tier ? `${choice.tier} ${name}` : name, type, rate?.unit, price, rate?.unit === 'per-guest' ? count : 1)
    }
  }

  if (settings.feePaise > 0) add('fee', settings.feeLabel || 'Event charges', 'fees', 'per-event', settings.feePaise, 1)
  const subtotal = Object.values(totals).reduce((sum, item) => sum + item, 0)
  if (!Number.isSafeInteger(subtotal)) return { overflow: true }
  const taxBasisPoints = Number.isInteger(settings.taxBasisPoints) ? settings.taxBasisPoints : 0
  if (taxBasisPoints > 0) {
    const tax = Number((BigInt(subtotal) * BigInt(taxBasisPoints) + 5000n) / 10000n)
    totals.tax = tax
    lines.push({ id: 'tax', name: 'Tax', category: 'tax', unit: 'percentage', basisPoints: taxBasisPoints, quantity: 1, totalPaise: tax })
  }
  const totalPaise = subtotal + totals.tax
  if (!Number.isSafeInteger(totalPaise)) return { overflow: true }
  return {
    currency: 'INR', guests: count, lines, pending, totals, totalPaise,
    perGuestPaise: count ? Math.round(totalPaise / count) : 0,
  }
}

export function quoteFingerprint(quote) {
  const value = JSON.stringify([
    quote.guests, quote.lines.map(({ id, pricePaise, quantity, creditPaise, totalPaise, unit, basisPoints }) => (
      [id, pricePaise, quantity, creditPaise, totalPaise, unit, basisPoints]
    )), quote.pending.map(({ id }) => id), quote.totalPaise,
  ])
  let hash = 0xcbf29ce484222325n
  for (const character of value) hash = BigInt.asUintN(64, (hash ^ BigInt(character.codePointAt(0))) * 0x100000001b3n)
  return hash.toString(16)
}

import assert from 'node:assert/strict'
import test from 'node:test'
import { calculateCustomizationTotals, calculateLineTotal } from './customizationPricing.js'
import { pricingTypes } from '../data/customizationPricingTypes.js'

const requirements = {
  guestCount: '100',
  menuPreference: 'mixed',
  vegetarianGuests: '60',
  nonVegetarianGuests: '40',
}

test('calculates vegetarian and non-vegetarian per-person items against their guest counts', () => {
  const vegetarianDish = {
    id: 'veg',
    isAvailable: true,
    dietary: 'vegetarian',
    pricingType: pricingTypes.PER_PERSON,
    price: 200,
  }
  const nonVegetarianDish = {
    id: 'non-veg',
    isAvailable: true,
    dietary: 'non-vegetarian',
    pricingType: pricingTypes.PER_PERSON,
    price: 300,
  }

  assert.equal(calculateLineTotal(vegetarianDish, {}, requirements), 12000)
  assert.equal(calculateLineTotal(nonVegetarianDish, {}, requirements), 12000)
})

test('calculates per-unit, fixed, and per-hour options with their selected quantities', () => {
  assert.equal(calculateLineTotal(
    { isAvailable: true, pricingType: pricingTypes.PER_UNIT, price: 40 },
    { quantity: 3 },
    requirements,
  ), 120)
  assert.equal(calculateLineTotal(
    { isAvailable: true, pricingType: pricingTypes.FIXED, price: 2500 },
    { quantity: 4 },
    requirements,
  ), 2500)
  assert.equal(calculateLineTotal(
    { isAvailable: true, pricingType: pricingTypes.PER_HOUR, price: 300, defaultHours: 4 },
    { quantity: 2, hours: 5 },
    requirements,
  ), 3000)
})

test('keeps quote-only options out of the estimate and reports them separately', () => {
  const totals = calculateCustomizationTotals({
    foodItems: [
      { id: 'dish', name: 'Dish', isAvailable: true, pricingType: pricingTypes.PER_PERSON, price: 100, dietary: 'all' },
      { id: 'quote', name: 'Photography', isAvailable: true, pricingType: pricingTypes.QUOTE, price: null },
    ],
    foodSelections: { dish: {}, quote: {} },
    cateringOptions: [],
    cateringSelections: {},
    additionalServices: [],
    additionalSelections: {},
    requirements: { guestCount: 10, menuPreference: 'vegetarian' },
  })

  assert.equal(totals.foodSubtotal, 1000)
  assert.equal(totals.grandTotal, 1000)
  assert.deepEqual(totals.quoteItems, [{ id: 'quote', name: 'Photography', group: 'Menu' }])
})

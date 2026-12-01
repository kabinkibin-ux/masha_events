import { pricingTypes } from '../data/customizationPricingTypes.js'

function numericValue(value, fallback = 0) {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? Math.max(0, parsed) : fallback
}

export function getApplicableGuestCount(item, requirements) {
  const totalGuests = numericValue(requirements.guestCount)
  if (requirements.menuPreference === 'mixed') {
    if (item.dietary === 'vegetarian') return numericValue(requirements.vegetarianGuests)
    if (item.dietary === 'non-vegetarian') return numericValue(requirements.nonVegetarianGuests)
  }
  if (requirements.menuPreference === 'vegetarian' && item.dietary === 'non-vegetarian') {
    return 0
  }
  return totalGuests
}

export function calculateLineTotal(item, selection, requirements) {
  if (!item || !item.isAvailable || item.pricingType === pricingTypes.QUOTE) return null

  const price = numericValue(item.price)
  const quantity = numericValue(selection?.quantity ?? item.defaultQuantity ?? 1)

  switch (item.pricingType) {
    case pricingTypes.PER_PERSON:
      return price * getApplicableGuestCount(item, requirements) * quantity
    case pricingTypes.PER_UNIT:
      return price * quantity
    case pricingTypes.FIXED:
      return price
    case pricingTypes.PER_HOUR:
      return price * quantity * numericValue(selection?.hours ?? item.defaultHours ?? 1)
    default:
      return null
  }
}

function summarizeSelections(catalog, selections, requirements, group) {
  let subtotal = 0
  const quoteItems = []

  Object.entries(selections).forEach(([id, selection]) => {
    const item = catalog.find((catalogItem) => catalogItem.id === id)
    if (!item || !item.isAvailable) return

    const lineTotal = calculateLineTotal(item, selection, requirements)
    if (lineTotal === null) {
      quoteItems.push({ id: item.id, name: item.name, group })
      return
    }
    subtotal += lineTotal
  })

  return { subtotal, quoteItems }
}

export function calculateCustomizationTotals({
  foodItems,
  foodSelections,
  cateringOptions,
  cateringSelections,
  additionalServices,
  additionalSelections,
  requirements,
}) {
  const food = summarizeSelections(foodItems, foodSelections, requirements, 'Menu')
  const catering = summarizeSelections(cateringOptions, cateringSelections, requirements, 'Catering')
  const additional = summarizeSelections(additionalServices, additionalSelections, requirements, 'Additional')

  return {
    foodSubtotal: food.subtotal,
    cateringSubtotal: catering.subtotal,
    additionalSubtotal: additional.subtotal,
    grandTotal: food.subtotal + catering.subtotal + additional.subtotal,
    quoteItems: [...food.quoteItems, ...catering.quoteItems, ...additional.quoteItems],
    selectedItemCount: Object.keys(foodSelections).length
      + Object.keys(cateringSelections).length
      + Object.keys(additionalSelections).length,
  }
}

export const eventTypes = [
  { id: 'wedding', name: 'Wedding' },
  { id: 'engagement', name: 'Engagement' },
  { id: 'birthday', name: 'Birthday' },
  { id: 'corporate', name: 'Corporate Event' },
  { id: 'baby-shower', name: 'Baby Shower' },
  { id: 'housewarming', name: 'House Warming' },
]

export const foodPreferences = {
  vegetarian: 'Vegetarian',
  'non-vegetarian': 'Non-Vegetarian',
  both: 'Both',
}

export const serviceGroups = [
  { id: 'staff', name: 'Catering Staff' },
  { id: 'water', name: 'Drinking Water' },
  { id: 'decoration', name: 'Decoration' },
  { id: 'welcome-drinks', name: 'Welcome Drinks' },
  { id: 'buffet', name: 'Buffet Setup' },
]

export const counterGroups = [
  { id: 'drinks-counter', name: 'Drinks Counter', description: 'Choose beverages for your guests.' },
  { id: 'popcorn-counter', name: 'Popcorn Counter', description: 'Choose the popcorn varieties to serve.' },
  { id: 'dessert-counter', name: 'Dessert Counter', description: 'Choose sweets to finish the meal.' },
  { id: 'live-snack-counter', name: 'Live Snack Counter', description: 'Choose snacks prepared for your guests.' },
]

export const optionGroups = [...serviceGroups, ...counterGroups]
const legacyOptionGroups = {
  'service-staff': 'staff',
  'buffet-setup': 'buffet',
  'floral-styling': 'decoration',
  'stage-backdrop': 'decoration',
}

export function resolveOptionGroup(record) {
  return record.category || legacyOptionGroups[record.slug]
}
export const buffetTiers = ['Standard', 'Premium']
export const buildYourOwn = { slug: 'build-your-own', name: 'Build Your Own Event', inclusions: [], addOns: optionGroups.map(({ name }) => name), levels: {} }

export function describeSelections(packagePlan, choices, options) {
  const included = []
  const addOns = []
  const upgrades = []
  const counters = []

  for (const group of optionGroups) {
    const level = packagePlan?.levels[group.id]
    const choice = choices[group.id]
    const items = options.filter((item) => item.group === group.id && choice?.optionIds.includes(item.id))
    const selected = { id: group.id, name: group.name, items: items.map(({ id, name }) => ({ id, name })) }

    if (level) {
      const preferences = items.filter((item) => !item.isUpgrade).map(({ id, name }) => ({ id, name }))
      included.push({ ...selected, level, items: preferences })
      const upgradeItems = items.filter((item) => item.isUpgrade).map(({ id, name }) => ({ id, name }))
      const upgradeTier = level === 'Standard' && choice?.tier === 'Premium' ? 'Premium' : undefined
      if (upgradeItems.length || upgradeTier) upgrades.push({ ...selected, level: upgradeTier, items: upgradeItems })
    } else if (choice?.enabled) {
      addOns.push({ ...selected, level: choice.tier })
    }

    if ((level || choice?.enabled) && counterGroups.includes(group)) {
      counters.push({ ...selected, included: Boolean(level) })
    }
  }

  return { included, addOns, upgrades, counters }
}

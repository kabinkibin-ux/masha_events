import { optionGroups } from './customizationRules.js'

const packageRules = [
  {
    slug: 'essential',
    name: 'Essential',
    menu: 'Standard Food Menu',
    levels: { staff: 'Included', water: 'Included' },
  },
  {
    slug: 'signature',
    name: 'Signature',
    menu: 'Custom Food Menu',
    levels: { staff: 'Included', water: 'Included', decoration: 'Basic', 'welcome-drinks': 'Included', buffet: 'Standard' },
  },
  {
    slug: 'grand-celebration',
    name: 'Grand Celebration',
    menu: 'Premium Custom Food Menu',
    levels: Object.fromEntries(optionGroups.map(({ id }) => [
      id, ['decoration', 'buffet'].includes(id) ? 'Premium' : 'Included',
    ])),
  },
]

function describePackage(plan) {
  return {
    ...plan,
    inclusions: [
      plan.menu,
      ...optionGroups.filter(({ id }) => plan.levels[id]).map(({ id, name }) => (
        plan.levels[id] === 'Included' ? name : `${plan.levels[id]} ${name}`
      )),
    ],
    addOns: optionGroups.filter(({ id }) => !plan.levels[id]).map(({ name }) => name),
  }
}

export const defaultPackages = packageRules.map(describePackage)

export function configurePackage(plan, record) {
  if (!Array.isArray(record?.includedServiceIds)) return plan
  const levels = Object.fromEntries(record.includedServiceIds.map((id) => [
    id, plan.levels[id] || (id === 'buffet' ? 'Standard' : 'Included'),
  ]))
  return describePackage({ ...plan, levels })
}

export function findPackageRecord(records, slug) {
  return records.find((record) => record.slug === slug)
    ?? records.find((record) => record.slug === `${slug}-package`)
    ?? records.find((record) => record.name?.trim().toLowerCase().replace(/\s+package$/, '').replace(/\s+/g, '-') === slug)
}

import { MealBundle, MenuItem, PricingPlan } from '../models/index.js'
import { defaultPackages, findPackageRecord } from './defaultPackages.js'

const normalizeName = (value) => String(value ?? '')
  .normalize('NFKC').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()

export const mealBundleSeeds = [
  {
    slug: 'traditional-south-indian-feast',
    name: 'Traditional South Indian Feast',
    dietary: 'vegetarian',
    description: 'Traditional South Indian vegetarian meal with steamed rice, sambar, rasam and payasam.',
    image: '/images/menu-plates/vegetarian.png',
    dishes: ['Steamed rice', 'Sambar', 'Rasam', 'Avial', 'Poriyal', 'Kootu', 'Appalam', 'Pickle', 'Curd', 'Payasam', 'Sweet'],
  },
  {
    slug: 'royal-kerala-sadya',
    name: 'Royal Kerala Sadya',
    dietary: 'vegetarian',
    description: 'Traditional Kerala sadya with matta rice, avial, thoran and ada pradhaman.',
    image: '/images/menu-plates/veg-biryani.webp',
    dishes: ['Kerala matta rice', 'Parippu', 'Sambar', 'Avial', 'Thoran', 'Olan', 'Kalan', 'Pachadi', 'Kichadi', 'Banana chips', 'Ada pradhaman', 'Palada payasam'],
  },
  {
    slug: 'north-indian-delight',
    name: 'North Indian Delight',
    dietary: 'vegetarian',
    description: 'North Indian vegetarian meal with butter naan, paneer butter masala and dal makhani.',
    image: '/images/menu-plates/vegetarian.png',
    dishes: ['Butter naan', 'Roti', 'Paneer butter masala', 'Dal makhani', 'Vegetable pulao', 'Gobi Manchurian', 'Gulab jamun', 'Ice cream'],
  },
  {
    slug: 'traditional-breakfast-bundle',
    name: 'Traditional Breakfast Bundle',
    dietary: 'vegetarian',
    description: 'Traditional breakfast with idli, dosa, pongal, medu vada and kesari.',
    image: '/images/menu-plates/dessert.png',
    dishes: ['Idli', 'Dosa', 'Pongal', 'Medu vada', 'Poori', 'Potato masala', 'Sambar', 'Chutneys', 'Kesari', 'Tea', 'Coffee'],
  },
  {
    slug: 'classic-chicken-feast',
    name: 'Classic Chicken Feast',
    dietary: 'non-vegetarian',
    description: 'Chicken biryani meal with chicken 65, brinjal curry and bread halwa.',
    image: '/images/menu/biryani.jpg',
    dishes: ['Chicken biryani', 'Chicken 65', 'Brinjal curry', 'Onion raita', 'Bread halwa', 'Welcome drink'],
  },
  {
    slug: 'royal-mutton-feast',
    name: 'Royal Mutton Feast',
    dietary: 'non-vegetarian',
    description: 'Mutton biryani meal with chicken fry, mutton pepper masala and bread halwa.',
    image: '/images/menu-plates/biryani.png',
    dishes: ['Mutton biryani', 'Chicken fry', 'Mutton pepper masala', 'Brinjal gravy', 'Raita', 'Bread halwa', 'Ice cream'],
  },
  {
    slug: 'coastal-seafood-feast',
    name: 'Coastal Seafood Feast',
    dietary: 'non-vegetarian',
    description: 'Coastal meal with traditional fish curry, fish fry and prawn masala.',
    image: '/images/menu-plates/seafood.png',
    dishes: ['Steamed rice', 'Traditional fish curry', 'Fish fry', 'Prawn masala', 'Vegetable side dishes', 'Rasam', 'Dessert'],
  },
  {
    slug: 'arabian-signature-feast',
    name: 'Arabian Signature Feast',
    dietary: 'non-vegetarian',
    description: 'Arabian meal with mandi rice, alfaham chicken, grilled chicken and hummus.',
    image: '/images/menu-plates/chicken.png',
    dishes: ['Mandi rice', 'Alfaham chicken', 'Grilled chicken', 'Kuboos', 'Hummus', 'Garlic mayonnaise', 'Fresh juice', 'Dessert'],
  },
  {
    slug: 'grand-celebration-feast',
    name: 'Grand Celebration Feast',
    dietary: 'non-vegetarian',
    description: 'Celebration meal with mutton biryani, parotta, chicken curry and mutton chukka.',
    image: '/images/menu-plates/biryani.png',
    dishes: ['Mutton biryani', 'Parotta', 'Chicken curry', 'Mutton chukka', 'Fish fry', 'Chicken lollipop', 'Dessert', 'Welcome drinks'],
  },
]

const defaultBundleSlug = 'traditional-south-indian-feast'

export async function seedMealBundles(models = {}) {
  const MealBundleModel = models.MealBundle || MealBundle
  const MenuItemModel = models.MenuItem || MenuItem
  const PricingPlanModel = models.PricingPlan || PricingPlan

  const menuItems = await MenuItemModel.find({}).select('name foodType').lean()
  const dishByNormalizedName = new Map()
  for (const item of menuItems) {
    const key = normalizeName(item.name)
    if (key && !dishByNormalizedName.has(key)) dishByNormalizedName.set(key, item)
  }

  const idsBySlug = {}
  for (const [displayOrder, seed] of mealBundleSeeds.entries()) {
    const dishIds = [...new Set(seed.dishes
      .map((name) => dishByNormalizedName.get(normalizeName(name))?._id)
      .filter(Boolean)
      .map(String))]
    const existing = await MealBundleModel.findOne({ slug: seed.slug })
      .select('_id image description dishIds dishNames displayOrder pricePaise')
      .lean()

    if (!existing) {
      const created = await MealBundleModel.create({
        slug: seed.slug,
        name: seed.name,
        description: seed.description,
        image: seed.image,
        dietary: seed.dietary,
        dishNames: seed.dishes,
        dishIds,
        minimumGuests: 1,
        isAvailable: true,
        isPublished: true,
        displayOrder,
      })
      idsBySlug[seed.slug] = String(created._id)
      continue
    }

    const patch = {}
    if (!Array.isArray(existing.dishNames) || !existing.dishNames.length) patch.dishNames = seed.dishes
    if (!existing.dishIds?.length && dishIds.length) patch.dishIds = dishIds
    if (!existing.image) patch.image = seed.image
    if (!existing.description) patch.description = seed.description
    if (existing.displayOrder === undefined || existing.displayOrder === null) patch.displayOrder = displayOrder
    if (Object.keys(patch).length) {
      await MealBundleModel.updateOne({ _id: existing._id }, { $set: patch }, { runValidators: true })
    }
    idsBySlug[seed.slug] = String(existing._id)
  }

  const bundleIds = mealBundleSeeds.map(({ slug }) => idsBySlug[slug])
  const defaultBundleId = idsBySlug[defaultBundleSlug]
  const packageRecords = await PricingPlanModel.find({})
    .select('name slug eligibleBundleIds defaultBundleId')
    .lean()

  for (const [displayOrder, plan] of defaultPackages.entries()) {
    const record = findPackageRecord(packageRecords, plan.slug)
    const settings = { eligibleBundleIds: bundleIds, defaultBundleId }
    if (!record) {
      const created = await PricingPlanModel.create({
        slug: plan.slug,
        name: plan.name,
        inclusions: plan.inclusions,
        addOns: plan.addOns,
        displayOrder,
        isPublished: true,
        ...settings,
      })
      idsBySlug[`package:${plan.slug}`] = String(created._id)
      continue
    }
    const patch = {}
    if (!Array.isArray(record.eligibleBundleIds) || !record.eligibleBundleIds.length) {
      patch.eligibleBundleIds = bundleIds
    }
    if (!record.defaultBundleId) patch.defaultBundleId = defaultBundleId
    if (Object.keys(patch).length) {
      await PricingPlanModel.updateOne({ _id: record._id }, { $set: patch }, { runValidators: true })
    }
  }

  return idsBySlug
}

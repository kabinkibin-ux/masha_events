import mongoose from 'mongoose'
import { getConfig } from '../src/config/env.js'
import { connectDatabase } from '../src/database.js'
import { seedMealBundles } from '../src/lib/seedMealBundles.js'

async function main() {
  const config = getConfig()
  if (!config.mongoUri) throw new Error('Set MONGODB_URI before seeding meal bundles')
  if (!(await connectDatabase(config))) throw new Error('Could not connect to MongoDB; meal bundle seed was not applied')
  const ids = await seedMealBundles()
  const bundleIds = Object.entries(ids).filter(([key]) => !key.startsWith('package:'))
  console.info(`Meal bundle seed complete: ${bundleIds.length} bundles present. Existing administrator prices and package eligibility were preserved.`)
}

main()
  .catch((error) => {
    console.error(`Meal bundle seed failed: ${error.message}`)
    process.exitCode = 1
  })
  .finally(async () => {
    if (mongoose.connection.readyState) await mongoose.disconnect()
  })

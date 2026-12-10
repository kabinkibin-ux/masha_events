import 'dotenv/config'
import mongoose from 'mongoose'

const uri = process.env.MONGODB_URI
if (!uri) {
  console.error('Set MONGODB_URI for the existing masha database before running this read-only check.')
  process.exit(1)
}

const client = new mongoose.mongo.MongoClient(uri, { serverSelectionTimeoutMS: 5000, appName: 'masha-portfolio-index-check' })
try {
  const db = client.db()
  if (db.databaseName !== 'masha') throw new Error('Use a MongoDB URI whose database is masha.')
  await client.connect()
  const collectionNames = ['events', 'eventitems', 'categories', 'media']
  const collections = await db.listCollections({ name: { $in: collectionNames } }, { nameOnly: true }).toArray()
  const existing = new Set(collections.map(({ name }) => name))
  const totals = await Promise.all(collectionNames.map(async (name) => ({
    collection: name,
    documents: existing.has(name) ? await db.collection(name).estimatedDocumentCount() : null,
  })))
  const items = db.collection('eventitems')
  const indexes = existing.has('eventitems') ? await items.indexes() : []
  const duplicateSlugs = await items.aggregate([
    { $group: { _id: { category: '$categoryId', slug: { $toLower: { $ifNull: ['$slug', ''] } } }, count: { $sum: 1 } } },
    { $match: { count: { $gt: 1 } } },
    { $count: 'groups' },
  ]).toArray()
  console.table(totals)
  console.log({
    duplicateCategorySlugGroups: duplicateSlugs[0]?.groups || 0,
    categorySlugUniqueIndex: indexes.some(({ key, unique }) => unique && key.categoryId === 1 && key.slug === 1),
    creationKeyUniqueIndex: indexes.some(({ key, unique, sparse }) => unique && sparse && key.creationKey === 1),
  })
  if (duplicateSlugs[0]?.groups) process.exitCode = 1
} catch (error) {
  console.error(error.message === 'Use a MongoDB URI whose database is masha.' ? error.message :
    `Read-only portfolio check could not finish (${error.codeName || error.name}). Check connectivity and read permissions.`)
  process.exitCode = 1
} finally {
  await client.close()
}

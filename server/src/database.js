import mongoose from 'mongoose'

export async function connectDatabase(config, logger = console) {
  if (!config.mongoUri) {
    logger.error('MONGODB_URI is not configured; API is starting in unavailable/readiness-failed mode')
    return false
  }
  try {
    await mongoose.connect(config.mongoUri, {
      serverSelectionTimeoutMS: 5000,
      connectTimeoutMS: 5000,
      maxPoolSize: 10,
    })
    logger.info('MongoDB connected')
    return true
  } catch (error) {
    logger.error('MongoDB connection failed; API is starting with readiness unavailable', { name: error.name })
    return false
  }
}

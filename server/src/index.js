import { getConfig } from './config/env.js'
import { connectDatabase } from './database.js'
import { createApp } from './app.js'

const config = getConfig()
const logger = console
await connectDatabase(config, logger)
if (config.mongoUri) {
  const mongoose = await import('mongoose')
  const retry = setInterval(() => {
    if (mongoose.default.connection.readyState === 0) connectDatabase(config, logger)
  }, 15_000)
  retry.unref()
}
const app = createApp(config, { logger })
const server = app.listen(config.port, () => {
  logger.info(`Masha API listening on port ${config.port}`)
})
server.requestTimeout = 10 * 60 * 1000
server.headersTimeout = 35_000

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    server.close(async () => {
      const mongoose = await import('mongoose')
      if (mongoose.default.connection.readyState) await mongoose.default.disconnect()
      process.exit(0)
    })
  })
}

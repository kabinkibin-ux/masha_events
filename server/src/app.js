import crypto from 'node:crypto'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import express from 'express'
import session from 'express-session'
import MongoStore from 'connect-mongo'
import helmet from 'helmet'
import cors from 'cors'
import rateLimit from 'express-rate-limit'
import mongoose from 'mongoose'
import { createAuthRouter } from './routes/auth.js'
import publicRouter from './routes/public.js'
import adminRouter from './routes/admin.js'
import menuBulkRouter from './routes/menuBulk.js'
import uploadsRouter from './routes/uploads.js'
import { adminVideoReviewsRouter, publicVideoReviewsRouter } from './routes/videoReviews.js'
import { createNotifier } from './services/notifications.js'
import { HttpError, sendError } from './lib/errors.js'

const thisDir = path.dirname(fileURLToPath(import.meta.url))
const serverDir = path.resolve(thisDir, '..')

function limiter(config, max, windowMs, message) {
  return rateLimit({
    windowMs,
    limit: max,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    handler: (_req, res) => sendError(res, 429, message, 'rate_limited'),
  })
}

class UnavailableSessionStore extends session.Store {
  get(_sid, callback) { callback(new Error('Persistent session store is unavailable without MongoDB')) }
  set(_sid, _value, callback) { callback(new Error('Persistent session store is unavailable without MongoDB')) }
  destroy(_sid, callback) { callback(new Error('Persistent session store is unavailable without MongoDB')) }
}

export function createApp(config, options = {}) {
  const app = express()
  app.disable('x-powered-by')
  app.set('trust proxy', config.trustProxy)
  app.locals.config = config
  app.locals.notifier = options.notifier || createNotifier(config, options.logger)
  app.locals.uploadDir = path.isAbsolute(config.uploadDir) ? config.uploadDir : path.resolve(serverDir, config.uploadDir)
  app.locals.videoUploadDir = path.isAbsolute(config.videoUploadDir)
    ? config.videoUploadDir
    : path.resolve(serverDir, config.videoUploadDir)

  app.use(helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'none'"],
        imgSrc: ["'self'", 'data:'],
        baseUri: ["'none'"],
        frameAncestors: ["'none'"],
      },
    },
  }))
  app.use((req, res, next) => {
    const origin = req.get('origin')
    if (origin && !config.corsOrigins.includes(origin)) {
      if (!config.production && /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin)) {
        return next()
      }
      return sendError(res, 403, 'Origin is not allowed', 'origin_not_allowed')
    }
    return next()
  })
  app.use(cors({
    origin: (origin, callback) => callback(null, origin && config.corsOrigins.includes(origin) ? origin : false),
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'X-CSRF-Token'],
    maxAge: 600,
  }))
  app.use(express.json({ limit: '32kb', strict: true }))
  app.use(express.urlencoded({ extended: false, limit: '16kb' }))

  const store = config.mongoUri && mongoose.connection.readyState === 1
    ? MongoStore.create({
      client: mongoose.connection.getClient(),
      ttl: Math.floor(config.sessionTtlMs / 1000),
      autoRemove: 'native',
      touchAfter: 86400,
    })
    : config.production ? new UnavailableSessionStore() : undefined
  app.use(session({
    name: config.sessionName,
    secret: config.sessionSecret,
    store,
    resave: false,
    saveUninitialized: false,
    rolling: true,
    cookie: {
      httpOnly: true,
      secure: config.cookieSecure,
      sameSite: config.cookieSameSite,
      maxAge: config.sessionTtlMs,
      path: '/',
    },
    genid: () => crypto.randomBytes(32).toString('hex'),
  }))

  app.use('/uploads', express.static(app.locals.uploadDir, {
    fallthrough: false,
    dotfiles: 'deny',
    index: false,
    immutable: true,
    maxAge: '1y',
    setHeaders(res) {
      res.setHeader('X-Content-Type-Options', 'nosniff')
      res.setHeader('Access-Control-Allow-Origin', '*')
      res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin')
    },
  }))
  app.use('/video-uploads', express.static(app.locals.videoUploadDir, {
    fallthrough: false,
    dotfiles: 'deny',
    index: false,
    immutable: true,
    maxAge: '1y',
    setHeaders(res) {
      res.setHeader('X-Content-Type-Options', 'nosniff')
      res.setHeader('Access-Control-Allow-Origin', '*')
      res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin')
    },
  }))

  app.get('/api/health', (_req, res) => res.json({ data: { status: 'ok' } }))
  const readiness = (_req, res) => {
    if (mongoose.connection.readyState !== 1) {
      return sendError(res, 503, 'Database is not connected', 'database_unavailable', {
        database: mongoose.connection.readyState === 2 ? 'connecting' : 'disconnected',
      })
    }
    return res.json({ data: { status: 'ready', database: 'connected' } })
  }
  app.get(['/api/ready', '/api/health/ready'], readiness)

  const authLimiter = limiter(config, config.loginMaxAttempts, config.loginWindowMs, 'Too many login attempts. Try again later.')
  const publicLimiter = limiter(config, config.publicRateMax, config.publicRateWindowMs, 'Too many requests. Try again later.')
  const requirePersistentSessionDatabase = (_req, res, next) => {
    if (!config.production || (config.mongoUri && mongoose.connection.readyState === 1)) return next()
    return sendError(res, 503, 'Database is not connected; request could not be completed', 'database_unavailable', {
      database: mongoose.connection.readyState === 2 ? 'connecting' : 'disconnected',
    })
  }
  app.use('/api/auth', requirePersistentSessionDatabase, createAuthRouter(authLimiter))
  app.use('/api/public', (req, res, next) => req.method === 'POST'
    ? publicLimiter(req, res, next)
    : next(), publicRouter)
  app.use('/api/public/video-reviews', publicVideoReviewsRouter)
  app.use('/api/admin', requirePersistentSessionDatabase)
  app.use('/api/admin/menu-bulk', menuBulkRouter)
  app.use('/api/admin/video-reviews', adminVideoReviewsRouter)
  app.use('/api/admin/media/upload', uploadsRouter)
  app.use('/api/admin/media', uploadsRouter)
  app.use('/api/admin', adminRouter)

  app.use((_req, _res, next) => next(new HttpError(404, 'Route was not found', 'not_found')))
  app.use((error, req, res, _next) => {
    if (res.headersSent) return
    if (error instanceof HttpError) return sendError(res, error.status, error.message, error.code, error.details)
    if (error?.type === 'entity.too.large') return sendError(res, 413, 'Request body is too large', 'payload_too_large')
    if (error?.type === 'entity.parse.failed') return sendError(res, 400, 'Request body contains invalid JSON', 'invalid_json')
    if (error?.status === 404 && error?.code === 'ENOENT') return sendError(res, 404, 'Resource was not found', 'not_found')
    if (error?.name === 'ValidationError') {
      const details = Object.fromEntries(Object.entries(error.errors || {}).map(([field, detail]) => [field, detail.message]))
      return sendError(res, 422, 'Please correct the submitted fields', 'validation_error', details)
    }
    if (error?.code === 11000) return sendError(res, 409, 'A record with that unique value already exists', 'duplicate_record')
    if (mongoose.connection.readyState !== 1) {
      return sendError(res, 503, 'Database is not connected; request could not be completed', 'database_unavailable', {
        database: mongoose.connection.readyState === 2 ? 'connecting' : 'disconnected',
      })
    }
    if (error?.name === 'CastError') return sendError(res, 400, 'Invalid resource value', 'invalid_value')
    ;(options.logger || console).error('Unhandled API error', { name: error.name, path: req.path })
    return sendError(res, 500, 'An unexpected server error occurred', 'internal_error')
  })
  return app
}

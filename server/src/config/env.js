import 'dotenv/config'
import path from 'node:path'

const integer = (env, name, fallback, min = 1) => {
  const value = Number(env[name] ?? fallback)
  if (!Number.isInteger(value) || value < min) throw new Error(`${name} must be an integer >= ${min}`)
  return value
}

export function getConfig(env = process.env) {
  const production = env.NODE_ENV === 'production'
  const sessionSecret = env.SESSION_SECRET || ''
  if (sessionSecret.length < 32) throw new Error('SESSION_SECRET must contain at least 32 characters')
  const mongoUri = (env.MONGODB_URI || '').trim()
  if (mongoUri) {
    if (/<[^<>]+>/.test(mongoUri)) {
      throw new Error('Replace the placeholder values in MONGODB_URI with real credentials before starting the API')
    }
    let mongoUrl
    try {
      mongoUrl = new URL(mongoUri)
    } catch {
      throw new Error('MONGODB_URI must start with mongodb:// or mongodb+srv:// and be a valid URL')
    }
    if (!['mongodb:', 'mongodb+srv:'].includes(mongoUrl.protocol) || !mongoUrl.hostname) {
      throw new Error('MONGODB_URI must start with mongodb:// or mongodb+srv:// and include a host')
    }
  }
  const sameSite = (env.COOKIE_SAME_SITE || 'lax').toLowerCase()
  if (!['strict', 'lax', 'none'].includes(sameSite)) throw new Error('COOKIE_SAME_SITE must be strict, lax, or none')
  const cookieSecure = production || env.COOKIE_SECURE === 'true'
  if (sameSite === 'none' && !cookieSecure) throw new Error('COOKIE_SECURE must be true when COOKIE_SAME_SITE=none')
  const maxUploadBytes = integer(env, 'MAX_UPLOAD_BYTES', 5242880)
  if (maxUploadBytes > 20 * 1024 * 1024) throw new Error('MAX_UPLOAD_BYTES cannot exceed 20971520')
  const maxVideoUploadBytes = integer(env, 'MAX_VIDEO_UPLOAD_BYTES', 104857600)
  if (maxVideoUploadBytes > 100 * 1024 * 1024) throw new Error('MAX_VIDEO_UPLOAD_BYTES cannot exceed 104857600')
  const videoUploadDir = env.VIDEO_UPLOAD_DIR || (production ? '' : './uploads/videos')
  if (production && !videoUploadDir) {
    throw new Error('VIDEO_UPLOAD_DIR must point to a mounted persistent video volume in production')
  }
  if (production && !path.isAbsolute(videoUploadDir)) {
    throw new Error('VIDEO_UPLOAD_DIR must be an absolute path to persistent storage in production')
  }

  return {
    nodeEnv: env.NODE_ENV || 'development',
    production,
    port: integer(env, 'PORT', 4000),
    mongoUri,
    sessionSecret,
    sessionName: env.SESSION_NAME || 'masha.sid',
    sessionTtlMs: integer(env, 'SESSION_TTL_MS', 2592000000),
    cookieSecure,
    cookieSameSite: sameSite,
    trustProxy: integer(env, 'TRUST_PROXY', 0, 0),
    corsOrigins: (env.CORS_ORIGINS || 'http://localhost:5173,http://127.0.0.1:5173,http://localhost:5174,http://127.0.0.1:5174,http://localhost:5175,http://127.0.0.1:5175').split(',').map((item) => item.trim()).filter(Boolean),
    uploadDir: env.UPLOAD_DIR || './uploads',
    maxUploadBytes,
    videoUploadDir,
    maxVideoUploadBytes,
    loginWindowMs: integer(env, 'LOGIN_WINDOW_MS', 900000),
    loginMaxAttempts: integer(env, 'LOGIN_MAX_ATTEMPTS', 8),
    publicRateWindowMs: integer(env, 'PUBLIC_RATE_WINDOW_MS', 900000),
    publicRateMax: integer(env, 'PUBLIC_RATE_MAX', 30),
    smtp: {
      host: env.SMTP_HOST || '',
      port: integer(env, 'SMTP_PORT', 587),
      secure: env.SMTP_SECURE === 'true',
      user: env.SMTP_USER || '',
      pass: env.SMTP_PASS || '',
      from: env.MAIL_FROM || '',
      recipient: env.ADMIN_NOTIFICATION_EMAIL || '',
    },
  }
}

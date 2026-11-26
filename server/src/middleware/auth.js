import crypto from 'node:crypto'
import { Admin } from '../models/index.js'
import { asyncHandler, sendError } from '../lib/errors.js'

const unsafeMethods = new Set(['POST', 'PUT', 'PATCH', 'DELETE'])

export function issueCsrfToken(req, res) {
  if (!req.session.csrfToken) req.session.csrfToken = crypto.randomBytes(32).toString('hex')
  res.set('Cache-Control', 'no-store')
  return res.json({ data: { token: req.session.csrfToken } })
}

export function requireCsrf(req, res, next) {
  if (!unsafeMethods.has(req.method)) return next()
  const expected = req.session?.csrfToken
  const supplied = req.get('x-csrf-token')
  const expectedBuffer = expected ? Buffer.from(expected) : Buffer.alloc(0)
  const suppliedBuffer = supplied ? Buffer.from(supplied) : Buffer.alloc(0)
  if (!expectedBuffer.length || !suppliedBuffer.length || expectedBuffer.length !== suppliedBuffer.length ||
      !crypto.timingSafeEqual(expectedBuffer, suppliedBuffer)) {
    return sendError(res, 403, 'A valid CSRF token is required', 'csrf_invalid')
  }
  return next()
}

export const requireAdmin = asyncHandler(async (req, res, next) => {
  const adminId = req.session?.adminId
  if (!adminId) return sendError(res, 401, 'Authentication required', 'unauthorized')
  const admin = await Admin.findById(adminId).select('email role passwordChangedAt').lean()
  if (!admin) {
    await new Promise((resolve) => req.session.destroy(() => resolve()))
    return sendError(res, 401, 'Authentication required', 'unauthorized')
  }
  if (admin.passwordChangedAt && Number(req.session.authenticatedAt) <= admin.passwordChangedAt.getTime()) {
    await new Promise((resolve) => req.session.destroy(() => resolve()))
    return sendError(res, 401, 'Authentication required', 'unauthorized')
  }
  req.admin = { id: String(admin._id), email: admin.email, name: admin.email.split('@')[0], role: admin.role }
  return next()
})

export function regenerateSession(req) {
  return new Promise((resolve, reject) => {
    req.session.regenerate((error) => error ? reject(error) : resolve())
  })
}

export function destroySession(req) {
  return new Promise((resolve, reject) => {
    req.session.destroy((error) => error ? reject(error) : resolve())
  })
}

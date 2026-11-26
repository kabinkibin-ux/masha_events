import express from 'express'
import bcrypt from 'bcryptjs'
import crypto from 'node:crypto'
import { Admin } from '../models/index.js'
import { asyncHandler, HttpError } from '../lib/errors.js'
import { issueCsrfToken, regenerateSession, destroySession, requireAdmin, requireCsrf } from '../middleware/auth.js'

const dummyHash = bcrypt.hashSync(crypto.randomBytes(32).toString('hex'), 12)

export function createAuthRouter(limiter) {
  const router = express.Router()
  router.get('/csrf', issueCsrfToken)
  router.post('/login', limiter, requireCsrf, asyncHandler(async (req, res) => {
    const emailValue = req.body?.email ?? req.body?.username
    const email = typeof emailValue === 'string' ? emailValue.trim().toLowerCase() : ''
    const password = typeof req.body?.password === 'string' ? req.body.password : ''
    if (!email || email.length > 254 || password.length > 200) {
      throw new HttpError(401, 'Invalid email or password', 'invalid_credentials')
    }
    const admin = await Admin.findOne({ email }).select('+passwordHash email role')
    const matches = await bcrypt.compare(password || 'invalid', admin?.passwordHash || dummyHash)
    if (!admin || !matches) throw new HttpError(401, 'Invalid email or password', 'invalid_credentials')

    await regenerateSession(req)
    req.session.adminId = String(admin._id)
    req.session.authenticatedAt = Date.now() + 1
    req.session.csrfToken = crypto.randomBytes(32).toString('hex')
    req.session.cookie.maxAge = req.app.locals.config.sessionTtlMs
    res.set('Cache-Control', 'no-store')
    return res.json({ data: { admin: { id: String(admin._id), email: admin.email, name: admin.email.split('@')[0], role: admin.role }, token: req.session.csrfToken } })
  }))

  router.get('/me', requireAdmin, (req, res) => res.json({ data: { admin: req.admin } }))

  router.post('/logout', requireCsrf, asyncHandler(async (req, res) => {
    await destroySession(req)
    res.clearCookie(req.app.locals.config.sessionName, {
      httpOnly: true,
      secure: req.app.locals.config.cookieSecure,
      sameSite: req.app.locals.config.cookieSameSite,
      path: '/',
    })
    res.status(200).json({ data: { loggedOut: true } })
  }))

  router.post('/change-password', requireCsrf, requireAdmin, asyncHandler(async (req, res) => {
    const currentPassword = typeof req.body?.currentPassword === 'string' ? req.body.currentPassword : ''
    const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : ''
    if (newPassword.length < 12 || newPassword.length > 200) {
      throw new HttpError(422, 'New password must contain at least 12 characters', 'validation_error', {
        newPassword: 'Use at least 12 characters',
      })
    }
    const admin = await Admin.findById(req.admin.id).select('+passwordHash')
    if (!admin || !(await bcrypt.compare(currentPassword, admin.passwordHash))) {
      throw new HttpError(401, 'Current password is incorrect', 'invalid_credentials')
    }
    admin.passwordHash = await bcrypt.hash(newPassword, 12)
    admin.passwordChangedAt = new Date()
    await admin.save()
    const csrfToken = req.session.csrfToken
    await regenerateSession(req)
    req.session.adminId = String(admin._id)
    req.session.authenticatedAt = Date.now() + 1
    req.session.csrfToken = csrfToken || crypto.randomBytes(32).toString('hex')
    req.session.cookie.maxAge = req.app.locals.config.sessionTtlMs
    res.set('Cache-Control', 'no-store')
    return res.json({ data: { changed: true, token: req.session.csrfToken } })
  }))
  return router
}

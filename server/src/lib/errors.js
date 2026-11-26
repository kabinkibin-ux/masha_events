export class HttpError extends Error {
  constructor(status, message, code = 'request_error', details) {
    super(message)
    this.status = status
    this.code = code
    this.details = details
  }
}

export function asyncHandler(handler) {
  return (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next)
}

export function sendError(res, status, message, code, details) {
  const error = { code, message }
  if (details) error.details = details
  return res.status(status).json({ error })
}

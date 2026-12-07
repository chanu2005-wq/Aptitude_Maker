const jwt = require('jsonwebtoken')
const config = require('../config/config')

const readToken = (req) => {
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    return req.headers.authorization.split(' ')[1]
  }
  return null
}

/**
 * Access control for admin enrichment endpoints. Accepts EITHER:
 *  1) ADMIN_API_TOKEN (Authorization: Bearer <token> or X-Admin-Token) — for
 *     service-to-service / scripts. The token is never sent to the browser.
 *  2) A valid JWT session with role === 'admin' — for the React admin UI.
 */
module.exports = function adminAccess(req, res, next) {
  const provided =
    (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')
      ? req.headers.authorization.slice(7)
      : req.headers['x-admin-token']) || ''

  if (config.chat.adminApiToken && provided === config.chat.adminApiToken) {
    return next()
  }

  const token = readToken(req)
  if (!token) {
    return res.status(401).json({ success: false, message: 'Not authorized, no token' })
  }
  try {
    const decoded = jwt.verify(token, config.jwtSecret)
    if (decoded.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Admin role required' })
    }
    req.user = { id: decoded.id, role: decoded.role, email: decoded.email }
    return next()
  } catch {
    return res.status(401).json({ success: false, message: 'Not authorized, token failed' })
  }
}

const config = require('../config/config')

/**
 * Protects AI enrichment / admin endpoints with ADMIN_API_TOKEN.
 * Send: Authorization: Bearer <ADMIN_API_TOKEN>  or  X-Admin-Token: <token>
 */
module.exports = function requireAdminApiToken(req, res, next) {
  const token = config.chat.adminApiToken
  if (!token) {
    return res.status(500).json({ success: false, message: 'ADMIN_API_TOKEN is not configured on the server' })
  }
  const provided =
    (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')
      ? req.headers.authorization.slice(7)
      : req.headers['x-admin-token']) || ''
  if (!provided || provided !== token) {
    return res.status(401).json({ success: false, message: 'Invalid or missing admin API token' })
  }
  next()
}

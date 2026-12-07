const express = require('express')
const router = express.Router()
const adminAccess = require('../middleware/adminAccess')
const {
  enrichBatch,
  enrichOne,
  reviewDecision,
  reviewQueue,
  enrichmentLog,
  missingFieldsReport,
} = require('../controllers/enrichController')

// All enrichment endpoints are protected by ADMIN_API_TOKEN (service) or a
// JWT admin session (React admin UI). The token is never sent to the browser.
router.use(adminAccess)

router.post('/questions/enrich', enrichBatch)
router.post('/questions/:id/enrich', enrichOne)
router.post('/questions/:id/review', reviewDecision)
router.get('/questions/review-queue', reviewQueue)
router.get('/questions/:id/enrichment-log', enrichmentLog)
router.get('/questions/missing-fields-report', missingFieldsReport)

module.exports = router

const Question = require('../models/Question')
const AiEnrichmentLog = require('../models/AiEnrichmentLog')
const { enrichQuestion, batchEnrich, getMissingFields } = require('../services/enrichService')
const asyncHandler = require('../utils/asyncHandler')

/**
 * POST /api/admin/questions/enrich?limit=50
 * Batch-enrich approved questions with missing fields.
 */
exports.enrichBatch = asyncHandler(async (req, res) => {
  const limit = Math.min(parseInt(req.query.limit, 10) || 50, 200)
  const stats = await batchEnrich({ limit, concurrency: 4 })
  res.json({ success: true, data: stats })
})

/**
 * POST /api/admin/questions/:id/enrich
 * Enrich a single question.
 */
exports.enrichOne = asyncHandler(async (req, res) => {
  const question = await Question.findById(req.params.id)
  if (!question) {
    return res.status(404).json({ success: false, message: 'Question not found' })
  }
  const result = await enrichQuestion(question)
  res.json({ success: true, data: result })
})

/**
 * GET /api/admin/questions/review-queue
 * Questions flagged needs_review = true.
 */
exports.reviewQueue = asyncHandler(async (req, res) => {
  const { page = 1, limit = 20 } = req.query
  const match = { needs_review: true, verificationStatus: 'approved', isActive: true }
  const questions = await Question.find(match)
    .sort({ createdAt: -1 })
    .limit(parseInt(limit, 10))
    .skip((parseInt(page, 10) - 1) * parseInt(limit, 10))
    .populate('topicId', 'name')
  const total = await Question.countDocuments(match)
  res.json({ success: true, count: questions.length, total, data: questions })
})

/**
 * GET /api/admin/questions/:id/enrichment-log
 * Enrichment change history for a question.
 */
exports.enrichmentLog = asyncHandler(async (req, res) => {
  const logs = await AiEnrichmentLog.find({ questionId: req.params.id }).sort({ created_at: -1 })
  res.json({ success: true, data: logs })
})

/**
 * POST /api/admin/questions/:id/review
 * Body: { field, decision: 'accept'|'reject', value? }
 * Accept or reject an individual AI-filled field during admin review.
 */
exports.reviewDecision = asyncHandler(async (req, res) => {
  const { field, decision, value } = req.body || {}
  if (!field || !['accept', 'reject'].includes(decision)) {
    return res.status(400).json({ success: false, message: 'field and decision (accept/reject) are required' })
  }
  const allowed = ['subtopic', 'correctAnswer', 'explanation', 'formula_used', 'tags']
  if (!allowed.includes(field)) {
    return res.status(400).json({ success: false, message: 'Unreviewable field' })
  }
  const question = await Question.findById(req.params.id)
  if (!question) {
    return res.status(404).json({ success: false, message: 'Question not found' })
  }
  const update = {}
  const aiFilled = [...(question.ai_filled_fields || [])]

  if (decision === 'accept') {
    update[field] = value !== undefined ? value : question[field]
    if (!aiFilled.includes(field)) aiFilled.push(field)
  } else {
    // Reject: clear the AI-filled value
    update[field] = null
    const idx = aiFilled.indexOf(field)
    if (idx >= 0) aiFilled.splice(idx, 1)
  }
  update.ai_filled_fields = aiFilled
  // If no AI-filled fields remain pending, clear the review flag.
  const remaining = aiFilled.length
  update.needs_review = remaining > 0

  const updated = await Question.findByIdAndUpdate(req.params.id, update, { new: true })
  res.json({ success: true, data: updated })
})

/**
 * GET /api/admin/questions/missing-fields-report
 * Count of approved questions missing each enrichable field.
 */
exports.missingFieldsReport = asyncHandler(async (req, res) => {
  const report = {}
  for (const field of ['subtopic', 'correctAnswer', 'explanation', 'formula_used', 'tags']) {
    let cond
    if (field === 'tags') cond = { tags: { $size: 0 } }
    else cond = { [field]: null }
    report[field] = await Question.countDocuments({
      verificationStatus: 'approved',
      isActive: true,
      ...cond,
    })
  }
  res.json({ success: true, data: report })
})

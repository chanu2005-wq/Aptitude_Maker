const mongoose = require('mongoose')
const Question = require('../models/Question')
const AiEnrichmentLog = require('../models/AiEnrichmentLog')
const { generateJsonContent, modelName, isConfigured } = require('../services/geminiClient')
const formulasKB = require('../services/formulasKB')
const { answersMatch } = require('../utils/scoring')

/**
 * Fields the enrichment service may fill. Human-entered values are NEVER
 * overwritten — only NULL/empty fields are candidates.
 */
const ENRICHABLE_FIELDS = ['subtopic', 'correctAnswer', 'explanation', 'formula_used', 'tags']

/**
 * Response schema for Gemini JSON-only output.
 */
const RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    subtopic: { type: ['string', 'null'] },
    difficulty: { type: ['string', 'null'] },
    correct_answer: { type: ['string', 'null'] },
    explanation: { type: ['string', 'null'] },
    formula_used: { type: ['string', 'null'] },
    tags: { type: 'array', items: { type: 'string' } },
    confidence: { type: 'number' },
  },
  required: ['subtopic', 'difficulty', 'correct_answer', 'explanation', 'formula_used', 'tags', 'confidence'],
}

/**
 * Return the list of real formulas.md headings (so formula_used can be validated).
 */
function availableFormulaHeadings() {
  return formulasKB
    .splitIntoSections(formulasKB.getContext('') || '')
    .map((s) => s.heading)
    .filter(Boolean)
}

/**
 * Detect which enrichable fields are NULL/empty on a question.
 */
function getMissingFields(q) {
  const missing = []
  for (const field of ENRICHABLE_FIELDS) {
    let value
    if (field === 'correctAnswer') value = q.correctAnswer
    else if (field === 'formula_used') value = q.formula_used
    else if (field === 'tags') value = q.tags
    else value = q[field]
    if (value === null || value === undefined || value === '') missing.push(field)
    if (field === 'tags' && (!Array.isArray(value) || value.length === 0)) missing.push(field)
  }
  return missing
}

/**
 * Sanitize user-facing question text for safe inclusion in a prompt (treat as data).
 */
function sanitizeForPrompt(text) {
  if (!text) return ''
  return String(text)
    .replace(/[`${}]/g, '') // neutralize template-literal / block escapes
    .slice(0, 2000)
}

/**
 * Build the JSON-generation prompt for Gemini. Grounded in formulas.md; the
 * model fills ONLY the missing fields and must not invent formulas.
 */
function buildPrompt(q, missingFields, headings) {
  const optionsText = (q.options || [])
    .map((o) => `- ${o.text}`)
    .join('\n') || '(no options - numerical question)'

  return `You are an aptitude-question classifier. Fill ONLY these missing fields: ${missingFields.join(', ')}.
Return STRICT JSON only, no prose. Do not invent formulas.

Question: ${sanitizeForPrompt(q.questionText)}
Options:
${optionsText}
Current difficulty: ${q.difficulty || '(not set)'}

Available formulas.md headings (formula_used MUST be one of these, else null):
${headings.join('\n')}

Rules:
1. subtopic: a concise subtopic name for this question.
2. difficulty: one of Easy, Medium, Hard, Mixed.
3. correct_answer: solve the question step by step internally, then state ONLY the final answer. For MCQ it must be exactly one of the option texts above; if unsure or it matches no option, set null.
4. explanation: one or two sentences explaining the answer.
5. formula_used: the single closest formulas.md heading from the list above, or null if none applies.
6. tags: 2-4 short topic tags.
7. confidence: 0.0 to 1.0. Set below 0.8 if unsure about correct_answer.
8. Never change approval status. Never overwrite a value a human entered (we only send missing fields).

Output ONLY the JSON object.`
}

/**
 * Validate and normalize the model's JSON output against reality.
 */
function normalizeModelOutput(q, raw, headings, options) {
  const changes = {}
  const filled = []

  const headingSet = new Set(headings.map((h) => h.trim()))

  // subtopic
  if (raw.subtopic && typeof raw.subtopic === 'string' && raw.subtopic.trim()) {
    changes.subtopic = raw.subtopic.trim()
    filled.push('subtopic')
  }

  // difficulty (only if currently null/empty — never overwrite human value)
  if (
    (!q.difficulty || q.difficulty === '') &&
    raw.difficulty &&
    ['Easy', 'Medium', 'Hard', 'Mixed'].includes(raw.difficulty)
  ) {
    changes.difficulty = raw.difficulty
    filled.push('difficulty')
  }

  // correct_answer: validate against options + confidence
  let correctAnswer = null
  if (raw.correct_answer && typeof raw.correct_answer === 'string' && raw.correct_answer.trim()) {
    const trimmed = raw.correct_answer.trim()
    const matchesOption = options.some((o) => answersMatch(o.text, trimmed))
    if (matchesOption && (raw.confidence == null || raw.confidence >= 0.8)) {
      correctAnswer = trimmed
      changes.correctAnswer = trimmed
      filled.push('correctAnswer')
    }
  }
  if (correctAnswer === null) changes.correctAnswer = null

  // explanation
  if (raw.explanation && typeof raw.explanation === 'string' && raw.explanation.trim()) {
    changes.explanation = raw.explanation.trim()
    filled.push('explanation')
  }

  // formula_used: must be a real heading
  let formulaUsed = null
  if (raw.formula_used && typeof raw.formula_used === 'string') {
    const cand = raw.formula_used.trim()
    if (headingSet.has(cand)) {
      formulaUsed = cand
      changes.formula_used = cand
      filled.push('formula_used')
    }
  }

  // tags
  if (Array.isArray(raw.tags) && raw.tags.length) {
    changes.tags = raw.tags.slice(0, 6).map((t) => String(t).trim()).filter(Boolean)
    filled.push('tags')
  }

  const confidence = typeof raw.confidence === 'number' ? raw.confidence : 0.5
  const needsReview =
    correctAnswer === null || confidence < 0.8 || !formulaUsed

  return {
    changes,
    filled,
    confidence,
    needsReview,
    correctAnswer,
    formulaUsed,
  }
}

/**
 * Enrich a single question: fill only its missing fields via Gemini (JSON),
 * validate against options/formulas.md, persist changes, and log them.
 * Returns { question, changes, filled, confidence, needsReview, skipped }.
 */
async function enrichQuestion(q) {
  const missing = getMissingFields(q)
  if (!missing.length) {
    return { question: q, changes: {}, filled: [], confidence: q.ai_confidence, needsReview: q.needs_review, skipped: true }
  }

  const headings = availableFormulaHeadings()
  const options = q.options || []
  const prompt = buildPrompt(q, missing, headings)

  const contents = [{ role: 'user', parts: [{ text: prompt }] }]
  let result
  let attempts = 0
  const maxAttempts = 4
  let backoffMs = 1000

  while (attempts < maxAttempts) {
    attempts += 1
    result = await generateJsonContent(contents, {})
    if (result.success) break
    if (result.status === 429 && attempts < maxAttempts) {
      await new Promise((r) => setTimeout(r, backoffMs))
      backoffMs *= 2
      continue
    }
    break
  }

  if (!result.success) {
    throw new Error(result.error || 'Gemini enrichment failed')
  }

  const normalized = normalizeModelOutput(q, result.data || {}, headings, options)

  const update = { ...normalized.changes }
  if (normalized.filled.length) {
    update.ai_filled_fields = [...new Set([...(q.ai_filled_fields || []), ...normalized.filled])]
  }
  update.ai_confidence = normalized.confidence
  update.needs_review = normalized.needsReview

  const updated = await Question.findByIdAndUpdate(q._id, update, { new: true })

  // Log every enrichment change (old value captured from the pre-update doc)
  const logEntries = normalized.filled.map((field) => {
    let oldValue
    if (field === 'correctAnswer') oldValue = q.correctAnswer
    else if (field === 'formula_used') oldValue = q.formula_used
    else if (field === 'tags') oldValue = q.tags
    else oldValue = q[field]
    return {
      questionId: q._id,
      field,
      old_value: oldValue,
      new_value: normalized.changes[field],
      model: modelName(),
      confidence: normalized.confidence,
    }
  })
  if (logEntries.length) {
    await AiEnrichmentLog.insertMany(logEntries)
  }

  return {
    question: updated,
    changes: normalized.changes,
    filled: normalized.filled,
    confidence: normalized.confidence,
    needsReview: normalized.needsReview,
    skipped: false,
  }
}

/**
 * Batch-enrich approved questions with missing fields.
 * Processes in small concurrent batches with retry/backoff on 429.
 * Returns stats.
 */
async function batchEnrich({ limit = 50, concurrency = 4 } = {}) {
  const query = {
    verificationStatus: 'approved',
    isActive: true,
    $or: ENRICHABLE_FIELDS.map((f) => {
      if (f === 'tags') return { tags: { $size: 0 } }
      return { [f]: null }
    }),
  }
  // Also include questions where the field is empty string / missing
  const questions = await Question.find(query)
    .limit(limit)
    .lean()

  const stats = {
    total: questions.length,
    enriched: 0,
    skipped: 0,
    needsReview: 0,
    errors: 0,
  }

  // Process in sequential chunks of `concurrency` to respect rate limits.
  for (let i = 0; i < questions.length; i += concurrency) {
    const chunk = questions.slice(i, i + concurrency)
    await Promise.all(
      chunk.map(async (q) => {
        try {
          const full = await Question.findById(q._id)
          if (!full) return
          const res = await enrichQuestion(full)
          if (res.skipped) { stats.skipped += 1; return }
          stats.enriched += 1
          if (res.needsReview) stats.needsReview += 1
        } catch (err) {
          stats.errors += 1
          console.error(`[enrich] question ${q._id} failed: ${err.message}`)
        }
      })
    )
    // Small pause between chunks to avoid hitting rate limits.
    if (i + concurrency < questions.length) {
      await new Promise((r) => setTimeout(r, 600))
    }
  }

  return stats
}

module.exports = {
  ENRICHABLE_FIELDS,
  getMissingFields,
  availableFormulaHeadings,
  enrichQuestion,
  batchEnrich,
  buildPrompt,
  normalizeModelOutput,
}

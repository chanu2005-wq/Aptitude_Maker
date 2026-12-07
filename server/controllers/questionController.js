const Question = require('../models/Question');
const Topic = require('../models/Topic');
const asyncHandler = require('../utils/asyncHandler');
const { answersMatch, sanitizeQuestion } = require('../utils/scoring');
const { batchEnrich } = require('../services/enrichService');

const isAdmin = (req) => req.user && req.user.role === 'admin';

/**
 * @desc    Get questions (filtered, paginated). Answers stripped unless admin.
 * @route   GET /api/questions
 * @access  Public (answers hidden)
 */
exports.getQuestions = asyncHandler(async (req, res) => {
  const {
    topic,
    subtopic,
    difficulty,
    tags,
    type,
    status,
    page = 1,
    limit = 20,
    verified = 'true',
    exclude_unreviewed,
    autoEnrich,
  } = req.query;

  const match = { isActive: true };
  if (topic) match.topicId = topic;
  if (subtopic) match.subtopic = subtopic;
  if (difficulty) match.difficulty = difficulty;
  if (type) match.questionType = type;
  if (tags) match.tags = tags;
  // Status filter (preferred) or legacy verified flag.
  if (status) match.verificationStatus = status;
  else if (verified === 'true') match.verificationStatus = 'approved';
  if (exclude_unreviewed === 'true') match.needs_review = false;

  // Auto-filter: when a filter targets a field that some approved questions are
  // missing, kick off enrichment in the background so they are classified and
  // included instead of silently dropped.
  const filterFields = []
  if (subtopic) filterFields.push('subtopic')
  if (difficulty) filterFields.push('difficulty')
  if (tags) filterFields.push('tags')
  if ((autoEnrich === 'true' || req.query.enrich_missing === 'true') && filterFields.length) {
    const missingQuery = {
      verificationStatus: 'approved',
      isActive: true,
      needs_review: false,
      $or: filterFields.map((f) => (f === 'tags' ? { tags: { $size: 0 } } : { [f]: null })),
    }
    batchEnrich({ limit: 50, concurrency: 2 }).catch((err) => {
      console.error('[auto-enrich] background enrichment failed:', err.message)
    })
  }

  const questions = await Question.find(match)
    .sort({ sourceFile: 1, sourceQuestionNumber: 1 })
    .limit(parseInt(limit, 10))
    .skip((parseInt(page, 10) - 1) * parseInt(limit, 10));
  const total = await Question.countDocuments(match);
  const includeAnswers = isAdmin(req);
  res.json({
    success: true,
    count: questions.length,
    total,
    data: questions.map((q) => sanitizeQuestion(q, { includeAnswers })),
  });
});

/**
 * @desc    Get single question (answers hidden unless admin)
 * @route   GET /api/questions/:id
 * @access  Public
 */
exports.getQuestion = asyncHandler(async (req, res) => {
  const question = await Question.findById(req.params.id);
  if (!question) {
    return res.status(404).json({ success: false, message: 'Question not found' });
  }
  res.json({
    success: true,
    data: sanitizeQuestion(question, { includeAnswers: isAdmin(req) }),
  });
});

/**
 * @desc    Check a practice answer (reveals correctness + explanation)
 * @route   POST /api/questions/:id/check
 * @access  Private
 */
exports.checkAnswer = asyncHandler(async (req, res) => {
  const { selectedAnswer } = req.body;
  const question = await Question.findById(req.params.id);
  if (!question) {
    return res.status(404).json({ success: false, message: 'Question not found' });
  }
  if (question.verificationStatus !== 'approved') {
    return res.status(400).json({ success: false, message: 'Question is not available for practice' });
  }
  const isCorrect = answersMatch(selectedAnswer, question.correctAnswer);
  res.json({
    success: true,
    data: {
      isCorrect,
      correctAnswer: question.correctAnswer,
      explanation: question.explanation || '',
      stepByStepSolution: question.stepByStepSolution || '',
    },
  });
});

/**
 * @desc    Create question
 * @route   POST /api/questions
 * @access  Private/Admin
 */
exports.createQuestion = asyncHandler(async (req, res) => {
  const question = await Question.create(req.body);
  await Topic.findByIdAndUpdate(question.topicId, { $inc: { questionCount: 1 } });
  res.status(201).json({ success: true, data: question });
});

/**
 * @desc    Update question
 * @route   PUT /api/questions/:id
 * @access  Private/Admin
 */
exports.updateQuestion = asyncHandler(async (req, res) => {
  const question = await Question.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true,
  });
  if (!question) {
    return res.status(404).json({ success: false, message: 'Question not found' });
  }
  res.json({ success: true, data: question });
});

/**
 * @desc    Delete question
 * @route   DELETE /api/questions/:id
 * @access  Private/Admin
 */
exports.deleteQuestion = asyncHandler(async (req, res) => {
  const question = await Question.findById(req.params.id);
  if (!question) {
    return res.status(404).json({ success: false, message: 'Question not found' });
  }
  await question.deleteOne();
  res.json({ success: true, message: 'Question removed' });
});

/**
 * @desc    Verify/approve or reject a question
 * @route   PATCH /api/questions/:id/verify
 * @access  Private/Admin
 */
exports.verifyQuestion = asyncHandler(async (req, res) => {
  const { status, notes, correctAnswer, explanation } = req.body;
  if (!['approved', 'rejected'].includes(status)) {
    return res.status(400).json({ success: false, message: 'Invalid status' });
  }
  const update = {
    verificationStatus: status,
    verificationNotes: notes || '',
    verifiedBy: req.user.id,
    verifiedAt: new Date(),
  };
  if (correctAnswer !== undefined) update.correctAnswer = correctAnswer;
  if (explanation !== undefined) update.explanation = explanation;
  const question = await Question.findByIdAndUpdate(req.params.id, update, { new: true });
  if (!question) {
    return res.status(404).json({ success: false, message: 'Question not found' });
  }
  res.json({ success: true, data: question });
});

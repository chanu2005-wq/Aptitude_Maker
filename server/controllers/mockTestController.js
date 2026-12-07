const Question = require('../models/Question');
const MockTest = require('../models/MockTest');
const DailyTest = require('../models/DailyTest');
const TestAttempt = require('../models/TestAttempt');
const { buildQuestionSet } = require('../services/testService');
const asyncHandler = require('../utils/asyncHandler');
const { answersMatch, sanitizeQuestion } = require('../utils/scoring');

const remainingSeconds = (test) => {
  const started = new Date(test.startedAt).getTime();
  const limit = (test.durationMinutes || 0) * 60 * 1000;
  return Math.max(0, Math.floor((started + limit - Date.now()) / 1000));
};

const scoreTest = async (test, status = 'submitted') => {
  const questions = await Question.find({
    _id: { $in: test.answers.map((a) => a.questionId) },
  });
  const byId = Object.fromEntries(questions.map((q) => [q._id.toString(), q]));

  let correct = 0;
  let incorrect = 0;
  let unattempted = 0;
  const topicWise = {};
  const detailed = [];

  for (const ans of test.answers) {
    const q = byId[ans.questionId.toString()];
    if (!q) continue;
    const topicKey = q.topicId.toString();
    if (!topicWise[topicKey]) topicWise[topicKey] = { correct: 0, incorrect: 0, unattempted: 0 };
    const isCorrect = answersMatch(ans.selectedAnswer, q.correctAnswer);

    if (!ans.isAnswered) {
      unattempted += 1;
      topicWise[topicKey].unattempted += 1;
    } else if (isCorrect) {
      correct += 1;
      topicWise[topicKey].correct += 1;
    } else {
      incorrect += 1;
      topicWise[topicKey].incorrect += 1;
    }

    detailed.push({
      questionId: q._id,
      topicId: q.topicId,
      questionText: q.questionText,
      options: q.options,
      correctAnswer: q.correctAnswer,
      selectedAnswer: ans.selectedAnswer,
      isCorrect: Boolean(ans.isAnswered && isCorrect),
      explanation: q.explanation,
      stepByStepSolution: q.stepByStepSolution,
      markedForReview: ans.markedForReview,
      sourceFile: q.sourceFile,
      sourceQuestionNumber: q.sourceQuestionNumber,
      questionType: q.questionType,
    });
  }

  const total = test.answers.length;
  const accuracy = total === 0 ? 0 : parseFloat(((correct / total) * 100).toFixed(2));
  const now = new Date();
  const timeTakenSeconds = Math.floor((now - new Date(test.startedAt)) / 1000);

  test.status = status;
  test.submittedAt = now;
  if (status === 'auto_submitted' || status === 'expired') test.expiredAt = now;
  test.timeTakenSeconds = timeTakenSeconds;
  test.correctAnswers = correct;
  test.incorrectAnswers = incorrect;
  test.unattempted = unattempted;
  test.score = correct;
  test.totalScore = correct;
  test.accuracy = accuracy;
  test.topicWisePerformance = topicWise;
  test.review = detailed;

  await test.save();

  return {
    testId: test._id,
    total,
    correct,
    incorrect,
    unattempted,
    score: correct,
    accuracy,
    timeTakenSeconds,
    durationMinutes: test.durationMinutes,
    topicWisePerformance: topicWise,
    questions: detailed,
    status: test.status,
  };
};

const expireIfNeeded = async (test) => {
  if (test.status !== 'in_progress') return null;
  if (!test.timeLimitEnforced) return null;
  if (remainingSeconds(test) > 0) return null;
  return scoreTest(test, 'auto_submitted');
};

/**
 * @desc    Configure and start a mock test (returns questions WITHOUT correct answers)
 * @route   POST /api/mocktest/configure
 * @access  Private
 */
exports.configureTest = asyncHandler(async (req, res) => {
  const {
    selectedTopics,
    numberOfQuestions,
    difficulty,
    durationMinutes,
    questionOrder,
    questionType,
    category,
    title,
    questionIds,
  } = req.body;

  // Auto-select reasoning topics if category is 'reasoning' and no topics selected
  let finalSelectedTopics = selectedTopics;
  if (category === 'reasoning' && (!selectedTopics || !selectedTopics.length)) {
    // Get all reasoning topic IDs from the Topic model
    const Topic = require('../models/Topic');
    const reasoningNames = [
      "Data Sufficiency & Interpretation", "Arrangements", "Logical Deductions",
      "Puzzles & Coding", "Time & Logic", "Syllogism", "Data Interpretation",
      "Coding-Decoding", "Logical Combinations", "Logical Sequence",
      "Calendar", "Blood Relations", "Direction Sense", "Seating Arrangement",
      "Number Series", "Clock", "Classification", "Series",
    ];
    const reasoningTopics = await Topic.find({ name: { $in: reasoningNames } }).lean();
    finalSelectedTopics = reasoningTopics.map((t) => t._id);
  }

  let questions;
  let count;

  if (questionIds && questionIds.length) {
    questions = await Question.find({
      _id: { $in: questionIds },
      isActive: true,
      verificationStatus: 'approved',
    }).lean();
    count = questions.length;
  } else {
    if (!finalSelectedTopics || !finalSelectedTopics.length) {
      return res.status(400).json({ success: false, message: 'Select at least one topic' });
    }
    const topicIds = selectedTopics.map((t) => (typeof t === 'object' ? t._id : t));
    const built = await buildQuestionSet({
      topicIds,
      numberOfQuestions,
      difficulty,
      questionOrder,
      questionType,
    });
    questions = built.questions;
    count = built.count;
  }

  if (count === 0) {
    return res
      .status(400)
      .json({ success: false, message: 'No approved questions available for selected topics' });
  }

  const safeQuestions = questions.map((q) => sanitizeQuestion(q, { includeAnswers: false }));
  const topicIds = [
    ...new Set(
      questions.map((q) => (q.topicId && q.topicId._id ? q.topicId._id : q.topicId).toString())
    ),
  ];

  const test = await MockTest.create({
    userId: req.user.id,
    title: title || 'Mock Test',
    selectedTopics: topicIds,
    questionIds: questions.map((q) => q._id),
    numberOfQuestions: count,
    difficulty: difficulty || 'Mixed',
    durationMinutes: durationMinutes || Math.max(10, count * 1.5),
    questionOrder: questionOrder || 'random',
    questionType: questionType || 'MIXED',
    status: 'in_progress',
    startedAt: new Date(),
    answers: safeQuestions.map((q) => ({ questionId: q._id })),
  });

  res.status(201).json({
    success: true,
    testId: test._id,
    questions: safeQuestions,
    numberOfQuestions: count,
    durationMinutes: test.durationMinutes,
    remainingSeconds: remainingSeconds(test),
    startedAt: test.startedAt,
  });
});

/**
 * @desc    Get a test (in progress) by id - ownership validated
 * @route   GET /api/mocktest/:id
 * @access  Private
 */
exports.getTest = asyncHandler(async (req, res) => {
  const test = await MockTest.findById(req.params.id);
  if (!test) {
    return res.status(404).json({ success: false, message: 'Test not found' });
  }
  if (test.userId.toString() !== req.user.id) {
    return res.status(403).json({ success: false, message: 'Not authorized' });
  }

  const expiredResult = await expireIfNeeded(test);
  if (expiredResult) {
    return res.json({ success: true, expired: true, data: expiredResult });
  }

  if (test.status !== 'in_progress') {
    return res.json({ success: true, data: test });
  }

  const questions = await Question.find({ _id: { $in: test.questionIds.length ? test.questionIds : test.answers.map((a) => a.questionId) } });
  const order = (test.questionIds.length ? test.questionIds : questions.map((q) => q._id)).map((id) =>
    id.toString()
  );
  const byId = Object.fromEntries(questions.map((q) => [q._id.toString(), q]));
  const safeQuestions = order
    .map((id) => byId[id])
    .filter(Boolean)
    .map((q) => sanitizeQuestion(q, { includeAnswers: false }));

  res.json({
    success: true,
    data: {
      _id: test._id,
      title: test.title,
      status: test.status,
      durationMinutes: test.durationMinutes,
      startedAt: test.startedAt,
      remainingSeconds: remainingSeconds(test),
      answers: test.answers,
      questions: safeQuestions,
      numberOfQuestions: test.numberOfQuestions,
    },
  });
});

/**
 * @desc    Save an answer (auto-save)
 * @route   POST /api/mocktest/:id/answer
 * @access  Private
 */
exports.saveAnswer = asyncHandler(async (req, res) => {
  const { questionId, selectedAnswer, markedForReview } = req.body;
  const test = await MockTest.findById(req.params.id);
  if (!test) {
    return res.status(404).json({ success: false, message: 'Test not found' });
  }
  if (test.userId.toString() !== req.user.id) {
    return res.status(403).json({ success: false, message: 'Not authorized' });
  }

  const expiredResult = await expireIfNeeded(test);
  if (expiredResult) {
    return res.status(400).json({ success: false, expired: true, message: 'Time expired', data: expiredResult });
  }

  if (test.status !== 'in_progress') {
    return res.status(400).json({ success: false, message: 'Test not in progress' });
  }

  const answerIdx = test.answers.findIndex((a) => a.questionId.toString() === questionId);
  if (answerIdx === -1) {
    return res.status(404).json({ success: false, message: 'Question not in this test' });
  }

  const answered = selectedAnswer !== null && selectedAnswer !== undefined && selectedAnswer !== '';
  test.answers[answerIdx].selectedAnswer = selectedAnswer;
  test.answers[answerIdx].isAnswered = answered;
  if (markedForReview !== undefined) test.answers[answerIdx].markedForReview = markedForReview;

  await test.save();
  res.json({ success: true, message: 'Answer saved', remainingSeconds: remainingSeconds(test) });
});

/**
 * @desc    Clear answer
 * @route   POST /api/mocktest/:id/clear
 * @access  Private
 */
exports.clearAnswer = asyncHandler(async (req, res) => {
  const { questionId } = req.body;
  const test = await MockTest.findById(req.params.id);
  if (!test || test.userId.toString() !== req.user.id) {
    return res.status(404).json({ success: false, message: 'Test not found' });
  }
  const expiredResult = await expireIfNeeded(test);
  if (expiredResult) {
    return res.status(400).json({ success: false, expired: true, message: 'Time expired', data: expiredResult });
  }
  const ans = test.answers.find((a) => a.questionId.toString() === questionId);
  if (!ans) return res.status(404).json({ success: false, message: 'Answer not found' });
  ans.selectedAnswer = null;
  ans.isAnswered = false;
  await test.save();
  res.json({ success: true, message: 'Answer cleared' });
});

/**
 * @desc    Submit test + server-side scoring
 * @route   POST /api/mocktest/:id/submit
 * @access  Private
 */
exports.submitTest = asyncHandler(async (req, res) => {
  const test = await MockTest.findById(req.params.id);
  if (!test) {
    return res.status(404).json({ success: false, message: 'Test not found' });
  }
  if (test.userId.toString() !== req.user.id) {
    return res.status(403).json({ success: false, message: 'Not authorized' });
  }
  if (test.status !== 'in_progress') {
    return res.status(400).json({ success: false, message: 'Test already submitted/expired' });
  }

  const timedOut = remainingSeconds(test) <= 0;
  const result = await scoreTest(test, timedOut ? 'auto_submitted' : 'submitted');

  // If this was a daily test attempt, update the DailyTest and store a separate TestAttempt
  if (test.dailyTestId) {
    try {
      const daily = await DailyTest.findById(test.dailyTestId);
      if (daily && daily.userId.toString() === req.user.id) {
        daily.status = 'submitted';
        daily.submittedAt = new Date();
        await daily.save();
      }
      await TestAttempt.create({
        userId: req.user.id,
        dailyTestId: test.dailyTestId,
        mockTestId: test._id,
        date: daily ? daily.date : null,
        score: result.correct,
        correctAnswers: result.correct,
        incorrectAnswers: result.incorrect,
        unattempted: result.unattempted,
        accuracy: result.accuracy,
        timeTakenSeconds: result.timeTakenSeconds,
        numberOfQuestions: result.total,
        submittedAt: new Date(),
      });
    } catch (e) {
      // Non-fatal: scoring already persisted
    }
  }

  res.json({ success: true, ...result });
});

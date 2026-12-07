const DailyTest = require('../models/DailyTest');
const MockTest = require('../models/MockTest');
const TestAttempt = require('../models/TestAttempt');
const Question = require('../models/Question');
const Topic = require('../models/Topic');
const { buildQuestionSet } = require('../services/testService');
const { sanitizeQuestion } = require('../utils/scoring');
const asyncHandler = require('../utils/asyncHandler');

const DEFAULT_TZ = 'Asia/Kolkata';
const DEFAULT_COUNT = 25;
const DEFAULT_DURATION = 30;

/**
 * Simple seeded PRNG (xorshift32) so daily test generation is deterministic per date.
 */
const createSeededRandom = (seed) => {
  let s = seed >>> 0;
  if (s === 0) s = 0x1234567;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return (s >>> 0) / 0x100000000;
  };
};

const stringToSeed = (str) => {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
};

const seededShuffle = (arr, seed) => {
  const rand = createSeededRandom(stringToSeed(seed));
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

/**
 * Get the calendar date string (YYYY-MM-DD) for a given timezone.
 */
const getLocalDate = (timezone = DEFAULT_TZ) => {
  return new Date().toLocaleString('en-CA', { timeZone: timezone }).split(',')[0]; // en-CA => YYYY-MM-DD
};

/**
 * Select a balanced, deterministic set of approved questions for a daily test.
 */
const selectDailyQuestions = async ({ count = DEFAULT_COUNT, excludeIds = [], timezone = DEFAULT_TZ }) => {
  const seed = `daily-${getLocalDate(timezone)}`;
  const questions = await Question.find({
    isActive: true,
    verificationStatus: 'approved',
    _id: { $nin: excludeIds },
  }).lean();

  if (questions.length === 0) return { questions: [], count: 0 };

  // Group by topic
  const byTopic = {};
  questions.forEach((q) => {
    const key = q.topicId ? q.topicId.toString() : '__none__';
    if (!byTopic[key]) byTopic[key] = [];
    byTopic[key].push(q);
  });

  const topicKeys = Object.keys(byTopic);
  // Shuffle topics and questions within topics deterministically
  const shuffledTopics = seededShuffle(topicKeys, `${seed}-topics`);
  Object.values(byTopic).forEach((arr, idx) => {
    byTopic[topicKeys[idx]] = seededShuffle(arr, `${seed}-topic-${idx}`);
  });

  // Allocate: every topic with questions gets at least 1, rest proportional
  const alloc = {};
  let remaining = count;
  topicKeys.forEach((k) => { alloc[k] = 0; });
  // first pass: one per topic (capped by availability)
  topicKeys.forEach((k) => {
    if (remaining > 0 && byTopic[k].length > 0) {
      alloc[k] += 1;
      remaining -= 1;
    }
  });
  // second pass: proportional to topic size
  while (remaining > 0) {
    let progressed = false;
    topicKeys.forEach((k) => {
      if (remaining <= 0) return;
      if (alloc[k] < byTopic[k].length) {
        alloc[k] += 1;
        remaining -= 1;
        progressed = true;
      }
    });
    if (!progressed) break; // pool exhausted
  }

  const selected = [];
  topicKeys.forEach((k) => {
    selected.push(...byTopic[k].slice(0, alloc[k]));
  });

  // Final deterministic shuffle of the whole set
  const ordered = seededShuffle(selected, `${seed}-final`);
  return { questions: ordered.slice(0, count), count: Math.min(ordered.length, count) };
};

/**
 * @desc    Get or generate today's daily test for the user
 * @route   GET /api/daily-test/today
 * @access  Private
 */
exports.getToday = asyncHandler(async (req, res) => {
  const userId = req.user.id;
  const timezone = (req.user && req.user.timezone) || DEFAULT_TZ;
  const date = getLocalDate(timezone);

  // Upsert-like: find existing daily test for this user+date
  let daily = await DailyTest.findOne({ userId, date }).lean();

  if (!daily) {
    // Determine recently attempted questions to avoid repetition
    const recentAttempts = await MockTest.find({
      userId,
      status: { $in: ['submitted', 'auto_submitted', 'expired'] },
      submittedAt: { $gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) },
    }).lean();
    const attemptedIds = new Set();
    recentAttempts.forEach((t) => {
      (t.answers || []).forEach((a) => attemptedIds.add(a.questionId.toString()));
    });

    let excludeIds = [];
    const totalApproved = await Question.countDocuments({
      isActive: true,
      verificationStatus: 'approved',
    });
    if (attemptedIds.size > 0 && totalApproved - attemptedIds.size >= DEFAULT_COUNT) {
      excludeIds = [...attemptedIds];
    }

    const seed = `daily-${getLocalDate(timezone)}`;
    const { questions, count } = await selectDailyQuestions({
      count: DEFAULT_COUNT,
      excludeIds,
      timezone,
    });

    if (count === 0) {
      return res.status(400).json({
        success: false,
        message: 'No approved questions available to generate a daily test.',
      });
    }

    const topicIds = [
      ...new Set(
        questions.map((q) => (q.topicId && q.topicId._id ? q.topicId._id : q.topicId).toString())
      ),
    ];

    daily = await DailyTest.create({
      userId,
      date,
      timezone,
      title: "Today's Mock Test",
      selectedTopics: topicIds,
      questionIds: questions.map((q) => q._id),
      numberOfQuestions: count,
      durationMinutes: DEFAULT_DURATION,
      difficulty: 'Mixed',
      status: 'generated',
      generatedAt: new Date(),
      config: { generatedBy: 'date', seed },
    });
  }

  // Return sanitized questions (no correct answers)
  const questionDocs = await Question.find({
    _id: { $in: daily.questionIds },
    isActive: true,
    verificationStatus: 'approved',
  }).lean();
  const order = daily.questionIds.map((id) => id.toString());
  const byId = Object.fromEntries(questionDocs.map((q) => [q._id.toString(), q]));
  const safeQuestions = order
    .map((id) => byId[id])
    .filter(Boolean)
    .map((q) => sanitizeQuestion(q, { includeAnswers: false }));

  const topics = await Topic.find({ _id: { $in: daily.selectedTopics } }).lean();
  const topicNames = topics.map((t) => t.name);

  // If a mock test is in progress for this daily test, expose its id for resume
  let activeTestId = null;
  if (daily.status === 'started' || daily.status === 'in_progress') {
    const active = await MockTest.findOne({
      userId,
      dailyTestId: daily._id,
      status: 'in_progress',
    }).lean();
    if (active) activeTestId = active._id.toString();
  }

  res.json({
    success: true,
    data: {
      _id: daily._id,
      date: daily.date,
      timezone: daily.timezone,
      title: daily.title,
      numberOfQuestions: daily.numberOfQuestions,
      durationMinutes: daily.durationMinutes,
      difficulty: daily.difficulty,
      status: daily.status,
      activeTestId,
      topics: topicNames,
      topicCount: daily.selectedTopics.length,
      questions: safeQuestions,
      remainingSeconds: daily.durationMinutes * 60,
      generatedAt: daily.generatedAt,
    },
  });
});

/**
 * @desc    Start today's daily test (create a MockTest attempt shell)
 * @route   POST /api/daily-test/:id/start
 * @access  Private
 */
exports.startDaily = asyncHandler(async (req, res) => {
  const daily = await DailyTest.findById(req.params.id);
  if (!daily) {
    return res.status(404).json({ success: false, message: 'Daily test not found' });
  }
  if (daily.userId.toString() !== req.user.id) {
    return res.status(403).json({ success: false, message: 'Not authorized' });
  }
  if (daily.status === 'submitted') {
    return res.status(400).json({ success: false, message: 'Daily test already completed for today' });
  }

  const questions = await Question.find({
    _id: { $in: daily.questionIds },
    isActive: true,
    verificationStatus: 'approved',
  }).lean();

  if (questions.length === 0) {
    return res.status(400).json({ success: false, message: 'No questions available for this daily test' });
  }

  const safeQuestions = questions.map((q) => sanitizeQuestion(q, { includeAnswers: false }));

  const test = await MockTest.create({
    userId: req.user.id,
    title: daily.title || "Today's Mock Test",
    dailyTestId: daily._id,
    selectedTopics: daily.selectedTopics,
    questionIds: questions.map((q) => q._id),
    numberOfQuestions: questions.length,
    difficulty: daily.difficulty,
    durationMinutes: daily.durationMinutes,
    questionOrder: 'random',
    questionType: 'MIXED',
    status: 'in_progress',
    startedAt: new Date(),
    answers: safeQuestions.map((q) => ({ questionId: q._id })),
  });

  daily.status = 'started';
  daily.startedAt = new Date();
  await daily.save();

  res.status(201).json({
    success: true,
    testId: test._id,
    dailyTestId: daily._id,
    questions: safeQuestions,
    numberOfQuestions: questions.length,
    durationMinutes: test.durationMinutes,
    remainingSeconds: test.durationMinutes * 60,
    startedAt: test.startedAt,
  });
});

/**
 * @desc    Submit a daily test attempt
 * @route   POST /api/daily-test/:id/submit
 * @access  Private
 */
exports.submitDaily = asyncHandler(async (req, res) => {
  const daily = await DailyTest.findById(req.params.id);
  if (!daily) {
    return res.status(404).json({ success: false, message: 'Daily test not found' });
  }
  if (daily.userId.toString() !== req.user.id) {
    return res.status(403).json({ success: false, message: 'Not authorized' });
  }

  // Find the in-progress mock test for this daily test
  let test = await MockTest.findOne({
    userId: req.user.id,
    dailyTestId: daily._id,
    status: 'in_progress',
  });

  if (!test) {
    return res.status(400).json({ success: false, message: 'No in-progress attempt found' });
  }

  // Score using existing logic (server-side, correct answers not exposed)
  const QuestionModel = require('../models/Question');
  const { answersMatch } = require('../utils/scoring');
  const questions = await QuestionModel.find({
    _id: { $in: test.answers.map((a) => a.questionId) },
  });
  const byId = Object.fromEntries(questions.map((q) => [q._id.toString(), q]));

  let correct = 0, incorrect = 0, unattempted = 0;
  const topicWise = {};
  const detailed = [];

  for (const ans of test.answers) {
    const q = byId[ans.questionId.toString()];
    if (!q) continue;
    const topicKey = q.topicId.toString();
    if (!topicWise[topicKey]) topicWise[topicKey] = { correct: 0, incorrect: 0, unattempted: 0 };
    const isCorrect = answersMatch(ans.selectedAnswer, q.correctAnswer);
    if (!ans.isAnswered) {
      unattempted += 1; topicWise[topicKey].unattempted += 1;
    } else if (isCorrect) {
      correct += 1; topicWise[topicKey].correct += 1;
    } else {
      incorrect += 1; topicWise[topicKey].incorrect += 1;
    }
    detailed.push({
      questionId: q._id, questionText: q.questionText, correctAnswer: q.correctAnswer,
      selectedAnswer: ans.selectedAnswer, isCorrect: Boolean(ans.isAnswered && isCorrect),
      explanation: q.explanation, stepByStepSolution: q.stepByStepSolution,
      sourceFile: q.sourceFile, sourceQuestionNumber: q.sourceQuestionNumber, topicId: q.topicId,
    });
  }

  const total = test.answers.length;
  const accuracy = total === 0 ? 0 : parseFloat(((correct / total) * 100).toFixed(2));
  const now = new Date();
  const timeTakenSeconds = Math.floor((now - new Date(test.startedAt)) / 1000);

  test.status = 'submitted';
  test.submittedAt = now;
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

  daily.status = 'submitted';
  daily.submittedAt = now;
  await daily.save();

  // Store a separate attempt record (do not overwrite daily result)
  await TestAttempt.create({
    userId: req.user.id,
    dailyTestId: daily._id,
    mockTestId: test._id,
    date: daily.date,
    score: correct,
    correctAnswers: correct,
    incorrectAnswers: incorrect,
    unattempted,
    accuracy,
    timeTakenSeconds,
    numberOfQuestions: total,
    submittedAt: now,
  });

  res.json({
    success: true,
    testId: test._id,
    total, correct, incorrect, unattempted, score: correct, accuracy,
    timeTakenSeconds, durationMinutes: test.durationMinutes, topicWisePerformance: topicWise,
    questions: detailed, status: 'submitted',
  });
});

/**
 * @desc    Get a daily test result (review)
 * @route   GET /api/daily-test/:id/result
 * @access  Private
 */
exports.getDailyResult = asyncHandler(async (req, res) => {
  const daily = await DailyTest.findById(req.params.id);
  if (!daily) {
    return res.status(404).json({ success: false, message: 'Daily test not found' });
  }
  if (daily.userId.toString() !== req.user.id) {
    return res.status(403).json({ success: false, message: 'Not authorized' });
  }

  const attempt = await TestAttempt.findOne({ userId: req.user.id, dailyTestId: daily._id })
    .sort({ submittedAt: -1 });
  const test = await MockTest.findById(daily.status === 'submitted' ? (attempt && attempt.mockTestId) : null)
    .lean();

  res.json({
    success: true,
    daily: {
      _id: daily._id, date: daily.date, title: daily.title,
      numberOfQuestions: daily.numberOfQuestions, durationMinutes: daily.durationMinutes,
      status: daily.status, submittedAt: daily.submittedAt,
    },
    attempt: attempt || null,
    test: test || null,
  });
});

/**
 * @desc    Daily test history for a user
 * @route   GET /api/daily-test/history
 * @access  Private
 */
exports.getDailyHistory = asyncHandler(async (req, res) => {
  const { page = 1, limit = 10 } = req.query;
  const attempts = await TestAttempt.find({ userId: req.user.id })
    .sort({ submittedAt: -1 })
    .limit(parseInt(limit, 10))
    .skip((parseInt(page, 10) - 1) * parseInt(limit, 10));
  const total = await TestAttempt.countDocuments({ userId: req.user.id });
  res.json({ success: true, count: attempts.length, total, data: attempts });
});

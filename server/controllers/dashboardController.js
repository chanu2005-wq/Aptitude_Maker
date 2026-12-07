const MockTest = require('../models/MockTest');
const Topic = require('../models/Topic');
const asyncHandler = require('../utils/asyncHandler');

/**
 * @desc    Dashboard analytics for a student
 * @route   GET /api/dashboard
 * @access  Private
 */
exports.getDashboard = asyncHandler(async (req, res) => {
  const userId = req.user.id;

  const tests = await MockTest.find({ userId, status: 'submitted' }).sort({ submittedAt: -1 });
  const totalTests = tests.length;

  let avgAccuracy = 0;
  let avgScore = 0;
  let totalQuestionsAttempted = 0;
  let correctTotal = 0;

  tests.forEach((t) => {
    avgAccuracy += t.accuracy || 0;
    avgScore += t.score || 0;
    totalQuestionsAttempted += (t.correctAnswers || 0) + (t.incorrectAnswers || 0);
    correctTotal += t.correctAnswers || 0;
  });
  if (totalTests) {
    avgAccuracy /= totalTests;
    avgScore /= totalTests;
  }

  // Strongest/weakest topic by accuracy from topicWisePerformance
  const topicStats = {};
  tests.forEach((t) => {
    const perf = t.topicWisePerformance || {};
    Object.entries(perf).forEach(([topicId, p]) => {
      if (!topicStats[topicId]) topicStats[topicId] = { correct: 0, total: 0 };
      topicStats[topicId].correct += p.correct || 0;
      topicStats[topicId].total += (p.correct || 0) + (p.incorrect || 0);
    });
  });

  let strongest = null;
  let weakest = null;
  let bestAcc = -1;
  let worstAcc = 101;
  Object.entries(topicStats).forEach(([topicId, s]) => {
    if (s.total === 0) return;
    const acc = (s.correct / s.total) * 100;
    if (acc > bestAcc) { bestAcc = acc; strongest = topicId; }
    if (acc < worstAcc) { worstAcc = acc; weakest = topicId; }
  });

  const recentTests = tests.slice(0, 5).map((t) => ({
    _id: t._id,
    title: t.title,
    score: t.score,
    accuracy: t.accuracy,
    submittedAt: t.submittedAt,
    numberOfQuestions: t.numberOfQuestions,
    correctAnswers: t.correctAnswers,
  }));

  const topicIds = Object.keys(topicStats);
  const topics = await Topic.find({ _id: { $in: topicIds } });
  const topicNameById = Object.fromEntries(topics.map((t) => [t._id.toString(), t.name]));
  const topicPerformance = topicIds.map((id) => {
    const s = topicStats[id];
    const accuracy = s.total ? (s.correct / s.total) * 100 : 0;
    return {
      topicId: id,
      name: topicNameById[id] || 'Topic',
      correct: s.correct,
      total: s.total,
      accuracy: parseFloat(accuracy.toFixed(2)),
    };
  });

  res.json({
    success: true,
    data: {
      totalTests,
      averageAccuracy: parseFloat(avgAccuracy.toFixed(2)),
      averageScore: parseFloat(avgScore.toFixed(2)),
      totalQuestionsAttempted,
      correctTotal,
      strongestTopic: strongest ? topicNameById[strongest] || strongest : null,
      weakestTopic: weakest ? topicNameById[weakest] || weakest : null,
      recommendedTopics: weakest ? [topicNameById[weakest] || weakest] : [],
      topicPerformance,
      recentTests,
    },
  });
});

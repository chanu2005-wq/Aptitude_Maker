const MockTest = require('../models/MockTest');
const asyncHandler = require('../utils/asyncHandler');

/**
 * @desc    Get test result / history for a user
 * @route   GET /api/results
 * @access  Private
 */
exports.getResults = asyncHandler(async (req, res) => {
  const { page = 1, limit = 10 } = req.query;
  const tests = await MockTest.find({ userId: req.user.id, status: 'submitted' })
    .sort({ submittedAt: -1 })
    .limit(parseInt(limit, 10))
    .skip((parseInt(page, 10) - 1) * parseInt(limit, 10));
  const total = await MockTest.countDocuments({ userId: req.user.id, status: 'submitted' });
  res.json({ success: true, count: tests.length, total, data: tests });
});

/**
 * @desc    Get single test result
 * @route   GET /api/results/:id
 * @access  Private
 */
exports.getResult = asyncHandler(async (req, res) => {
  const test = await MockTest.findById(req.params.id);
  if (!test) {
    return res.status(404).json({ success: false, message: 'Result not found' });
  }
  if (test.userId.toString() !== req.user.id) {
    return res.status(403).json({ success: false, message: 'Not authorized' });
  }
  const payload = test.toObject();
  if ((!payload.review || !payload.review.length) && payload.answers) {
    payload.review = payload.answers;
  }
  res.json({ success: true, data: payload });
});

const User = require('../models/User');
const Topic = require('../models/Topic');
const Question = require('../models/Question');
const MockTest = require('../models/MockTest');
const asyncHandler = require('../utils/asyncHandler');

/**
 * @desc    Admin stats
 * @route   GET /api/admin/stats
 * @access  Private/Admin
 */
exports.getStats = asyncHandler(async (req, res) => {
  const users = await User.countDocuments();
  const topics = await Topic.countDocuments();
  const questions = await Question.countDocuments();
  const pending = await Question.countDocuments({ verificationStatus: 'pending' });
  const approved = await Question.countDocuments({ verificationStatus: 'approved' });
  const tests = await MockTest.countDocuments();
  res.json({
    success: true,
    data: { users, topics, questions, pending, approved, tests },
  });
});

/**
 * @desc    List pending questions for review
 * @route   GET /api/admin/questions/pending
 * @access  Private/Admin
 */
exports.getPendingQuestions = asyncHandler(async (req, res) => {
  const questions = await Question.find({ verificationStatus: 'pending' })
    .populate('topicId', 'name')
    .sort({ createdAt: -1 });
  res.json({ success: true, count: questions.length, data: questions });
});

/**
 * @desc    Import report
 * @route   GET /api/admin/import-report
 * @access  Private/Admin
 */
exports.getImportReport = asyncHandler(async (req, res) => {
  const bySource = await Question.aggregate([
    { $group: { _id: '$sourceFile', count: { $sum: 1 }, approved: { $sum: { $cond: [{ $eq: ['$verificationStatus', 'approved'] }, 1, 0] } }, pending: { $sum: { $cond: [{ $eq: ['$verificationStatus', 'pending'] }, 1, 0] } }, rejected: { $sum: { $cond: [{ $eq: ['$verificationStatus', 'rejected'] }, 1, 0] } } } },
  ]);
  res.json({ success: true, data: bySource });
});

/**
 * @desc    List all users
 * @route   GET /api/admin/users
 * @access  Private/Admin
 */
exports.getUsers = asyncHandler(async (req, res) => {
  const users = await User.find().select('-password').sort({ createdAt: -1 });
  res.json({ success: true, count: users.length, data: users });
});

/**
 * @desc    Test statistics
 * @route   GET /api/admin/test-stats
 * @access  Private/Admin
 */
exports.getTestStats = asyncHandler(async (req, res) => {
  const stats = await MockTest.aggregate([
    {
      $group: {
        _id: '$status',
        count: { $sum: 1 },
        avgAccuracy: { $avg: '$accuracy' },
      },
    },
  ]);
  res.json({ success: true, data: stats });
});

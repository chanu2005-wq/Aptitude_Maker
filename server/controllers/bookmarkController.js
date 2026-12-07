const Bookmark = require('../models/Bookmark');
const Question = require('../models/Question');
const asyncHandler = require('../utils/asyncHandler');

/**
 * @desc    Get user's bookmarks
 * @route   GET /api/bookmarks
 * @access  Private
 */
exports.getBookmarks = asyncHandler(async (req, res) => {
  const bookmarks = await Bookmark.find({ userId: req.user.id })
    .populate('questionId')
    .sort({ createdAt: -1 });
  res.json({ success: true, count: bookmarks.length, data: bookmarks });
});

/**
 * @desc    Add bookmark
 * @route   POST /api/bookmarks
 * @access  Private
 */
exports.addBookmark = asyncHandler(async (req, res) => {
  const { questionId } = req.body;
  let bookmark = await Bookmark.findOne({ userId: req.user.id, questionId });
  if (bookmark) {
    return res.status(400).json({ success: false, message: 'Already bookmarked' });
  }
  bookmark = await Bookmark.create({ userId: req.user.id, questionId });
  res.status(201).json({ success: true, data: bookmark });
});

/**
 * @desc    Remove bookmark
 * @route   DELETE /api/bookmarks/:id
 * @access  Private
 */
exports.removeBookmark = asyncHandler(async (req, res) => {
  await Bookmark.findOneAndDelete({ userId: req.user.id, questionId: req.params.id });
  res.json({ success: true, message: 'Bookmark removed' });
});

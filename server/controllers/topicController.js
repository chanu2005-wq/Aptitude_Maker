const Topic = require('../models/Topic');
const Question = require('../models/Question');
const asyncHandler = require('../utils/asyncHandler');

/**
 * @desc    Get all topics (with question counts)
 * @route   GET /api/topics
 * @access  Public
 */
exports.getTopics = asyncHandler(async (req, res) => {
  const topics = await Topic.find().sort({ name: 1 });
  // Enrich with verified question counts
  const enriched = await Promise.all(
    topics.map(async (t) => {
      const count = await Question.countDocuments({
        topicId: t._id,
        isActive: true,
        verificationStatus: 'approved',
      });
      return {
        _id: t._id,
        name: t.name,
        description: t.description,
        questionCount: count,
        isActive: t.isActive,
      };
    })
  );
  res.json({ success: true, count: enriched.length, data: enriched });
});

/**
 * @desc    Get single topic
 * @route   GET /api/topics/:id
 * @access  Public
 */
exports.getTopic = asyncHandler(async (req, res) => {
  const topic = await Topic.findById(req.params.id);
  if (!topic) {
    return res.status(404).json({ success: false, message: 'Topic not found' });
  }
  res.json({ success: true, data: topic });
});

/**
 * @desc    Create topic
 * @route   POST /api/topics
 * @access  Private/Admin
 */
exports.createTopic = asyncHandler(async (req, res) => {
  const topic = await Topic.create(req.body);
  res.status(201).json({ success: true, data: topic });
});

/**
 * @desc    Update topic
 * @route   PUT /api/topics/:id
 * @access  Private/Admin
 */
exports.updateTopic = asyncHandler(async (req, res) => {
  const topic = await Topic.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true,
  });
  if (!topic) {
    return res.status(404).json({ success: false, message: 'Topic not found' });
  }
  res.json({ success: true, data: topic });
});

/**
 * @desc    Delete topic
 * @route   DELETE /api/topics/:id
 * @access  Private/Admin
 */
exports.deleteTopic = asyncHandler(async (req, res) => {
  const topic = await Topic.findById(req.params.id);
  if (!topic) {
    return res.status(404).json({ success: false, message: 'Topic not found' });
  }
  await topic.deleteOne();
  res.json({ success: true, message: 'Topic removed' });
});

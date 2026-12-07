const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const {
  getTopics,
  getTopic,
  createTopic,
  updateTopic,
  deleteTopic,
} = require('../controllers/topicController');

router.route('/').get(getTopics).post(protect, authorize('admin'), createTopic);
router
  .route('/:id')
  .get(getTopic)
  .put(protect, authorize('admin'), updateTopic)
  .delete(protect, authorize('admin'), deleteTopic);

module.exports = router;

const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const {
  getQuestions,
  getQuestion,
  checkAnswer,
  createQuestion,
  updateQuestion,
  deleteQuestion,
  verifyQuestion,
} = require('../controllers/questionController');
const { optionalAuth } = require('../middleware/auth');

router.route('/').get(optionalAuth, getQuestions).post(protect, authorize('admin'), createQuestion);
router.post('/:id/check', protect, checkAnswer);
router.route('/:id/verify').patch(protect, authorize('admin'), verifyQuestion);
router.route('/:id').get(optionalAuth, getQuestion).put(protect, authorize('admin'), updateQuestion).delete(protect, authorize('admin'), deleteQuestion);

module.exports = router;

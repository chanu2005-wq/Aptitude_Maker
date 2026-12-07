const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const {
  configureTest,
  getTest,
  saveAnswer,
  clearAnswer,
  submitTest,
} = require('../controllers/mockTestController');

router.post('/configure', protect, configureTest);
router.get('/:id', protect, getTest);
router.post('/:id/answer', protect, saveAnswer);
router.post('/:id/clear', protect, clearAnswer);
router.post('/:id/submit', protect, submitTest);

module.exports = router;

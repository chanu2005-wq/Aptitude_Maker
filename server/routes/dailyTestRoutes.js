const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const {
  getToday,
  startDaily,
  submitDaily,
  getDailyResult,
  getDailyHistory,
} = require('../controllers/dailyTestController');

router.get('/today', protect, getToday);
router.post('/:id/start', protect, startDaily);
router.post('/:id/submit', protect, submitDaily);
router.get('/:id/result', protect, getDailyResult);
router.get('/history', protect, getDailyHistory);

module.exports = router;

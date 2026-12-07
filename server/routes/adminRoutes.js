const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const {
  getStats,
  getPendingQuestions,
  getImportReport,
  getUsers,
  getTestStats,
} = require('../controllers/adminController');

router.route('/stats').get(protect, authorize('admin'), getStats);
router.route('/questions/pending').get(protect, authorize('admin'), getPendingQuestions);
router.route('/import-report').get(protect, authorize('admin'), getImportReport);
router.route('/users').get(protect, authorize('admin'), getUsers);
router.route('/test-stats').get(protect, authorize('admin'), getTestStats);

module.exports = router;

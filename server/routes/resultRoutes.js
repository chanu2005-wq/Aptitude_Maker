const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const {
  getResults,
  getResult,
} = require('../controllers/resultController');

router.route('/').get(protect, getResults);
router.route('/:id').get(protect, getResult);

module.exports = router;

const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const { getStatus, explain } = require('../controllers/aiController');

router.get('/status', getStatus);
router.post('/explain', protect, explain);

module.exports = router;

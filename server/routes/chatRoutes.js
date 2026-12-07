const express = require('express');
const router = express.Router();
const {
  chat,
  feedback,
  history,
} = require('../controllers/chatController');
const { getStatus } = require('../controllers/aiController');

// Mounted at /api/chat in server.js
router.post('/', chat);
router.post('/feedback', feedback);
router.get('/history/:sessionId', history);
router.get('/status', getStatus);

module.exports = router;

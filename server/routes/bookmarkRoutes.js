const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const {
  getBookmarks,
  addBookmark,
  removeBookmark,
} = require('../controllers/bookmarkController');

router.route('/').get(protect, getBookmarks).post(protect, addBookmark);
router.route('/:id').delete(protect, removeBookmark);

module.exports = router;

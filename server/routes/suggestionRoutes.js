const express = require('express');
const router = express.Router();
const {
  createSuggestion,
  getSuggestions,
} = require('../controllers/suggestionController');
const { protect, admin } = require('../middleware/authMiddleware');

router.route('/')
  .post(createSuggestion)
  .get(protect, admin, getSuggestions);

module.exports = router;

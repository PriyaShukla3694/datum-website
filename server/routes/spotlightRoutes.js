const express = require('express');
const router = express.Router();
const {
  getSpotlight,
  createSpotlight,
} = require('../controllers/spotlightController');
const { protect, admin } = require('../middleware/authMiddleware');

router.route('/')
  .get(getSpotlight)
  .post(protect, admin, createSpotlight);

module.exports = router;

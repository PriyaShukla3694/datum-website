const express = require('express');
const router = express.Router();
const {
  getPlacedSeniors,
  createPlacedSenior,
  updatePlacedSenior,
  deletePlacedSenior,
} = require('../controllers/placedSeniorController');
const { protect, admin } = require('../middleware/authMiddleware');

router.route('/')
  .get(getPlacedSeniors)
  .post(protect, admin, createPlacedSenior);

router.route('/:id')
  .put(protect, admin, updatePlacedSenior)
  .delete(protect, admin, deletePlacedSenior);

module.exports = router;

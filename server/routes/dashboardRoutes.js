const express = require('express');
const router = express.Router();
const { getStats, getActivities, logActivity } = require('../controllers/dashboardController');
const { protect, admin } = require('../middleware/authMiddleware');

router.get('/stats', protect, admin, getStats);
router.get('/activities', protect, admin, getActivities);
router.post('/activities', protect, admin, logActivity);

module.exports = router;

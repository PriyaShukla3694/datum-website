const express = require('express');
const router = express.Router();
const {
  authUser,
  registerUser,
  getUserProfile,
  setupInitialAdmin,
} = require('../controllers/authController');
const { protect, admin } = require('../middleware/authMiddleware');

router.post('/login', authUser);
router.post('/register', protect, admin, registerUser);
router.get('/me', protect, getUserProfile);
router.post('/setup', setupInitialAdmin);

module.exports = router;

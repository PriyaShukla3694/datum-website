const express = require('express');
const router = express.Router();
const {
  getUserProfile,
  updateUserPoints,
  getUsers,
  updateUser,
  deleteUser,
} = require('../controllers/userController');
const { protect, admin } = require('../middleware/authMiddleware');

router.get('/profile', protect, getUserProfile);
router.get('/', protect, admin, getUsers);
router.put('/points', protect, admin, updateUserPoints);
router.put('/:id', protect, admin, updateUser);
router.delete('/:id', protect, admin, deleteUser);

module.exports = router;

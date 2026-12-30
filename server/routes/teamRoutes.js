const express = require('express');
const router = express.Router();
const {
  getTeamMembers,
  getTeamMemberById,
  createTeamMember,
  updateTeamMember,
  deleteTeamMember,
} = require('../controllers/teamController');
const { protect, admin } = require('../middleware/authMiddleware');
const upload = require('../middleware/uploadMiddleware');

router.route('/')
  .get(getTeamMembers)
  .post(protect, admin, upload.single('teamPhoto'), createTeamMember);

router.route('/:id')
  .get(getTeamMemberById)
  .put(protect, admin, upload.single('teamPhoto'), updateTeamMember)
  .delete(protect, admin, deleteTeamMember);

module.exports = router;

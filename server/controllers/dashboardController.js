const Event = require('../models/Event');
const TeamMember = require('../models/TeamMember');
const Achievement = require('../models/Achievement');
const GalleryImage = require('../models/GalleryImage');
const User = require('../models/User');
const Activity = require('../models/Activity');

// @desc    Get dashboard stats
// @route   GET /api/dashboard/stats
// @access  Private/Admin
const getStats = async (req, res) => {
  try {
    const eventCount = await Event.countDocuments({});
    const teamCount = await TeamMember.countDocuments({ isActive: true });
    const achievementCount = await Achievement.countDocuments({});
    const galleryCount = await GalleryImage.countDocuments({});
    const userCount = await User.countDocuments({});

    res.json({
      success: true,
      data: {
        events: { count: eventCount, change: '+12%', trend: 'up' },
        team: { count: teamCount, change: '+8%', trend: 'up' },
        achievements: { count: achievementCount, change: '+2%', trend: 'up' },
        gallery: { count: galleryCount, change: '+0%', trend: 'neutral' },
        users: { count: userCount, change: '+5%', trend: 'up' },
      }
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get recent activities
// @route   GET /api/dashboard/activities
// @access  Private/Admin
const getActivities = async (req, res) => {
  try {
    const activities = await Activity.find().sort({ timestamp: -1 }).limit(10);
    res.json({
      success: true,
      data: activities
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Log a new activity
// @route   POST /api/dashboard/activities
// @access  Private/Admin
const logActivity = async (req, res) => {
  try {
    const { action, details, status } = req.body;
    const activity = await Activity.create({
      user: req.user.name,
      userRole: req.user.role,
      action,
      details,
      status: status || 'success',
    });

    res.status(201).json({
      success: true,
      data: activity
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  getStats,
  getActivities,
  logActivity,
};

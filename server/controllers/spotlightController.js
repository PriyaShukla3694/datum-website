const Spotlight = require('../models/Spotlight');

// @desc    Get current active spotlight
// @route   GET /api/spotlight
// @access  Public
exports.getSpotlight = async (req, res) => {
  try {
    const spotlight = await Spotlight.findOne({ isActive: true }).sort({ createdAt: -1 });
    res.status(200).json({
      success: true,
      data: spotlight,
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
};

// @desc    Create/Update spotlight
// @route   POST /api/spotlight
// @access  Private/Admin
exports.createSpotlight = async (req, res) => {
  try {
    // Set all other spotlights to inactive
    await Spotlight.updateMany({}, { isActive: false });
    
    const spotlight = await Spotlight.create(req.body);
    res.status(201).json({
      success: true,
      data: spotlight,
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
};

const Suggestion = require('../models/Suggestion');

// @desc    Create a new suggestion
// @route   POST /api/suggestions
// @access  Public
exports.createSuggestion = async (req, res) => {
  try {
    const suggestion = await Suggestion.create(req.body);
    res.status(201).json({
      success: true,
      data: suggestion,
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
};

// @desc    Get all suggestions (for admin)
// @route   GET /api/suggestions
// @access  Private/Admin
exports.getSuggestions = async (req, res) => {
  try {
    const suggestions = await Suggestion.find().sort({ createdAt: -1 });
    res.status(200).json({
      success: true,
      data: suggestions,
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
};

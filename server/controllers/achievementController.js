const Achievement = require('../models/Achievement');

// @desc    Get all achievements
// @route   GET /api/achievements
// @access  Public
const getAchievements = async (req, res) => {
  const achievements = await Achievement.find({}).sort({ year: -1, order: 1 });
  res.json(achievements);
};

// @desc    Get single achievement
// @route   GET /api/achievements/:id
// @access  Public
const getAchievementById = async (req, res) => {
  const achievement = await Achievement.findById(req.params.id);

  if (achievement) {
    res.json(achievement);
  } else {
    res.status(404).json({ message: 'Achievement not found' });
  }
};

// @desc    Create achievement
// @route   POST /api/achievements
// @access  Private/Admin
const createAchievement = async (req, res) => {
  const { year, title, description, order } = req.body;

  const achievement = new Achievement({
    year,
    title,
    description,
    order: order || 0,
  });

  const createdAchievement = await achievement.save();
  res.status(201).json(createdAchievement);
};

// @desc    Update achievement
// @route   PUT /api/achievements/:id
// @access  Private/Admin
const updateAchievement = async (req, res) => {
  const { year, title, description, order } = req.body;

  const achievement = await Achievement.findById(req.params.id);

  if (achievement) {
    achievement.year = year || achievement.year;
    achievement.title = title || achievement.title;
    achievement.description = description || achievement.description;
    achievement.order = order !== undefined ? order : achievement.order;

    const updatedAchievement = await achievement.save();
    res.json(updatedAchievement);
  } else {
    res.status(404).json({ message: 'Achievement not found' });
  }
};

// @desc    Delete achievement
// @route   DELETE /api/achievements/:id
// @access  Private/Admin
const deleteAchievement = async (req, res) => {
  const achievement = await Achievement.findById(req.params.id);

  if (achievement) {
    await achievement.deleteOne();
    res.json({ message: 'Achievement removed' });
  } else {
    res.status(404).json({ message: 'Achievement not found' });
  }
};

module.exports = {
  getAchievements,
  getAchievementById,
  createAchievement,
  updateAchievement,
  deleteAchievement,
};

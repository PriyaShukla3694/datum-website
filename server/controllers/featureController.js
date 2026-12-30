const Feature = require('../models/Feature');

// @desc    Get all features
// @route   GET /api/features
// @access  Public
const getFeatures = async (req, res) => {
  try {
    const features = await Feature.find({}).sort({ order: 1 });
    res.json(features);
  } catch (error) {
    res.status(500).json({ message: 'Server error fetching features', error: error.message });
  }
};

// @desc    Create a feature
// @route   POST /api/features
// @access  Private/Admin
const createFeature = async (req, res) => {
  try {
    const { title, description, iconName, order } = req.body;
    const feature = new Feature({ title, description, iconName, order });
    const createdFeature = await feature.save();
    res.status(201).json(createdFeature);
  } catch (error) {
    res.status(400).json({ message: 'Invalid feature data', error: error.message });
  }
};

// @desc    Update a feature
// @route   PUT /api/features/:id
// @access  Private/Admin
const updateFeature = async (req, res) => {
  try {
    const { title, description, iconName, order } = req.body;
    const feature = await Feature.findById(req.params.id);

    if (feature) {
      feature.title = title || feature.title;
      feature.description = description || feature.description;
      feature.iconName = iconName || feature.iconName;
      feature.order = order !== undefined ? order : feature.order;

      const updatedFeature = await feature.save();
      res.json(updatedFeature);
    } else {
      res.status(404).json({ message: 'Feature not found' });
    }
  } catch (error) {
    res.status(400).json({ message: 'Invalid feature data', error: error.message });
  }
};

// @desc    Delete a feature
// @route   DELETE /api/features/:id
// @access  Private/Admin
const deleteFeature = async (req, res) => {
  try {
    const feature = await Feature.findById(req.params.id);
    if (feature) {
      await feature.deleteOne();
      res.json({ message: 'Feature removed' });
    } else {
      res.status(404).json({ message: 'Feature not found' });
    }
  } catch (error) {
    res.status(500).json({ message: 'Server error deleting feature', error: error.message });
  }
};

module.exports = {
  getFeatures,
  createFeature,
  updateFeature,
  deleteFeature
};

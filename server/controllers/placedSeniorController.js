const PlacedSenior = require('../models/PlacedSenior');

// @desc    Get all placed seniors
// @route   GET /api/placed-seniors
// @access  Public
const getPlacedSeniors = async (req, res) => {
  try {
    const seniors = await PlacedSenior.find({}).sort({ order: 1 });
    res.json(seniors);
  } catch (error) {
    res.status(500).json({ message: 'Server error fetching placed seniors', error: error.message });
  }
};

// @desc    Create a placed senior
// @route   POST /api/placed-seniors
// @access  Private/Admin
const createPlacedSenior = async (req, res) => {
  try {
    const { name, company, image, order } = req.body;
    const senior = new PlacedSenior({ name, company, image, order });
    const createdSenior = await senior.save();
    res.status(201).json(createdSenior);
  } catch (error) {
    res.status(400).json({ message: 'Invalid data', error: error.message });
  }
};

// @desc    Update a placed senior
// @route   PUT /api/placed-seniors/:id
// @access  Private/Admin
const updatePlacedSenior = async (req, res) => {
  try {
    const { name, company, image, order } = req.body;
    const senior = await PlacedSenior.findById(req.params.id);

    if (senior) {
      senior.name = name || senior.name;
      senior.company = company || senior.company;
      senior.image = image || senior.image;
      senior.order = order !== undefined ? order : senior.order;

      const updatedSenior = await senior.save();
      res.json(updatedSenior);
    } else {
      res.status(404).json({ message: 'Senior not found' });
    }
  } catch (error) {
    res.status(400).json({ message: 'Invalid data', error: error.message });
  }
};

// @desc    Delete a placed senior
// @route   DELETE /api/placed-seniors/:id
// @access  Private/Admin
const deletePlacedSenior = async (req, res) => {
  try {
    const senior = await PlacedSenior.findById(req.params.id);
    if (senior) {
      await senior.deleteOne();
      res.json({ message: 'Senior removed' });
    } else {
      res.status(404).json({ message: 'Senior not found' });
    }
  } catch (error) {
    res.status(500).json({ message: 'Server error deleting senior', error: error.message });
  }
};

module.exports = {
  getPlacedSeniors,
  createPlacedSenior,
  updatePlacedSenior,
  deletePlacedSenior
};

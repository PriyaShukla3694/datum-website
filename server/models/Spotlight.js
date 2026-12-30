const mongoose = require('mongoose');

const spotlightSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Please add a name'],
  },
  role: {
    type: String,
    required: [true, 'Please add a role/department'],
  },
  image: {
    type: String,
    required: [true, 'Please add an image URL'],
  },
  achievement: {
    type: String,
    required: [true, 'Please add the achievement description'],
  },
  month: {
    type: String,
    required: [true, 'Please specify the month (e.g., March 2026)'],
  },
  quote: {
    type: String,
  },
  isActive: {
    type: Boolean,
    default: true,
  },
}, {
  timestamps: true,
});

module.exports = mongoose.model('Spotlight', spotlightSchema);

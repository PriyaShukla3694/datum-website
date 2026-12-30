const mongoose = require('mongoose');

const featureSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    trim: true
  },
  description: {
    type: String,
    required: true
  },
  iconName: {
    type: String,
    required: true,
    help: 'Name of the Lucide icon to use (e.g., Code2, Users, TrendingUp)'
  },
  order: {
    type: Number,
    default: 0
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('Feature', featureSchema);

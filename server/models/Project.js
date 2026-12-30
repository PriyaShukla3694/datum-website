const mongoose = require('mongoose');

const projectSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Please add a project title'],
  },
  description: {
    type: String,
    required: [true, 'Please add a description'],
  },
  image: {
    type: String,
    required: [true, 'Please add a cover image URL'],
  },
  githubUrl: {
    type: String,
  },
  demoUrl: {
    type: String,
  },
  tags: [{
    type: String,
  }],
  author: {
    type: String,
    required: [true, 'Please add the author name'],
  },
  featured: {
    type: Boolean,
    default: false,
  },
}, {
  timestamps: true,
});

module.exports = mongoose.model('Project', projectSchema);

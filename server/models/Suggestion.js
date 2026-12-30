const mongoose = require('mongoose');

const suggestionSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Please add a name'],
  },
  email: {
    type: String,
    required: [true, 'Please add an email'],
    match: [
      /^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/,
      'Please add a valid email',
    ],
  },
  suggestionType: {
    type: String,
    enum: ['Improvement', 'Event Idea', 'Feedback', 'Other'],
    default: 'Improvement',
  },
  content: {
    type: String,
    required: [true, 'Please add the suggestion content'],
    maxlength: [1000, 'Suggestion cannot be more than 1000 characters'],
  },
  status: {
    type: String,
    enum: ['pending', 'reviewed', 'implemented'],
    default: 'pending',
  },
}, {
  timestamps: true,
});

module.exports = mongoose.model('Suggestion', suggestionSchema);

const mongoose = require('mongoose');

const galleryImageSchema = new mongoose.Schema(
  {
    url: {
      type: String,
      default: '',
    },
    imagePath: {
      type: String,
      default: '',
    },
    title: {
      type: String,
      required: true,
    },
    category: {
      type: String,
      required: true,
    },
    description: {
      type: String,
      default: '',
    },
    tags: {
      type: [String],
      default: [],
    },
    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    isFeatured: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

const GalleryImage = mongoose.model('GalleryImage', galleryImageSchema);
module.exports = GalleryImage;

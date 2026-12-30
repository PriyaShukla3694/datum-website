const GalleryImage = require('../models/GalleryImage');
const fs = require('fs');
const path = require('path');

// @desc    Get all gallery images
// @route   GET /api/gallery
// @access  Public
const getGalleryImages = async (req, res) => {
  const keyword = req.query.keyword
    ? {
        title: {
          $regex: req.query.keyword,
          $options: 'i',
        },
      }
    : {};

  const category = req.query.category ? { category: req.query.category } : {};

  const images = await GalleryImage.find({ ...keyword, ...category })
    .populate('uploadedBy', 'name email')
    .sort({ createdAt: -1 });
  
  res.json(images);
};

// @desc    Get single gallery image
// @route   GET /api/gallery/:id
// @access  Public
const getGalleryImageById = async (req, res) => {
  const image = await GalleryImage.findById(req.params.id).populate('uploadedBy', 'name email');

  if (image) {
    res.json(image);
  } else {
    res.status(404).json({ message: 'Image not found' });
  }
};

// @desc    Upload an image
// @route   POST /api/gallery
// @access  Private/Admin
const uploadImage = async (req, res) => {
  const { title, category, description, tags, url, isFeatured } = req.body;
  
  let imagePath = '';
  if (req.file) {
    imagePath = `/uploads/gallery/${req.file.filename}`;
  }

  // Parse tags if it's sent as a comma separated string
  let parsedTags = [];
  if (tags) {
    parsedTags = Array.isArray(tags) ? tags : tags.split(',').map(tag => tag.trim());
  }

  const image = new GalleryImage({
    title,
    category,
    description: description || '',
    tags: parsedTags,
    url: url || '',
    imagePath,
    uploadedBy: req.user._id,
    isFeatured: isFeatured === 'true' || isFeatured === true,
  });

  const createdImage = await image.save();
  // populate before returning
  await createdImage.populate('uploadedBy', 'name');
  res.status(201).json(createdImage);
};

// @desc    Delete an image
// @route   DELETE /api/gallery/:id
// @access  Private/Admin
const deleteImage = async (req, res) => {
  const image = await GalleryImage.findById(req.params.id);

  if (image) {
    if (image.imagePath) {
      const filePath = path.join(__dirname, '..', image.imagePath);
      if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
    }
    
    await image.deleteOne();
    res.json({ message: 'Image removed' });
  } else {
    res.status(404).json({ message: 'Image not found' });
  }
};

// @desc    Get all categories
// @route   GET /api/gallery/categories
// @access  Public
const getCategories = async (req, res) => {
  const categories = await GalleryImage.distinct('category');
  res.json(categories);
};

module.exports = {
  getGalleryImages,
  getGalleryImageById,
  uploadImage,
  deleteImage,
  getCategories,
};

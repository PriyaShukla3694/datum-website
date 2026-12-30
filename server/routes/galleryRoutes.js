const express = require('express');
const router = express.Router();
const {
  getGalleryImages,
  getGalleryImageById,
  uploadImage,
  deleteImage,
  getCategories,
} = require('../controllers/galleryController');
const { protect, admin } = require('../middleware/authMiddleware');
const upload = require('../middleware/uploadMiddleware');

router.route('/')
  .get(getGalleryImages)
  .post(protect, admin, upload.single('galleryImage'), uploadImage);

router.get('/categories', getCategories);

router.route('/:id')
  .get(getGalleryImageById)
  .delete(protect, admin, deleteImage);

module.exports = router;

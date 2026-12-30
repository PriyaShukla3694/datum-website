const Video = require('../models/Video');

// @desc    Get all videos
// @route   GET /api/videos
// @access  Public
const getVideos = async (req, res) => {
  try {
    const videos = await Video.find({}).sort({ order: 1 });
    res.json(videos);
  } catch (error) {
    res.status(500).json({ message: 'Server error fetching videos', error: error.message });
  }
};

// @desc    Create a video
// @route   POST /api/videos
// @access  Private/Admin
const createVideo = async (req, res) => {
  try {
    const { title, subtitle, src, accent, tag, order } = req.body;
    const video = new Video({ title, subtitle, src, accent, tag, order });
    const createdVideo = await video.save();
    res.status(201).json(createdVideo);
  } catch (error) {
    res.status(400).json({ message: 'Invalid video data', error: error.message });
  }
};

// @desc    Update a video
// @route   PUT /api/videos/:id
// @access  Private/Admin
const updateVideo = async (req, res) => {
  try {
    const { title, subtitle, src, accent, tag, order } = req.body;
    const video = await Video.findById(req.params.id);

    if (video) {
      video.title = title || video.title;
      video.subtitle = subtitle || video.subtitle;
      video.src = src || video.src;
      video.accent = accent || video.accent;
      video.tag = tag || video.tag;
      video.order = order !== undefined ? order : video.order;

      const updatedVideo = await video.save();
      res.json(updatedVideo);
    } else {
      res.status(404).json({ message: 'Video not found' });
    }
  } catch (error) {
    res.status(400).json({ message: 'Invalid video data', error: error.message });
  }
};

// @desc    Delete a video
// @route   DELETE /api/videos/:id
// @access  Private/Admin
const deleteVideo = async (req, res) => {
  try {
    const video = await Video.findById(req.params.id);
    if (video) {
      await video.deleteOne();
      res.json({ message: 'Video removed' });
    } else {
      res.status(404).json({ message: 'Video not found' });
    }
  } catch (error) {
    res.status(500).json({ message: 'Server error deleting video', error: error.message });
  }
};

module.exports = {
  getVideos,
  createVideo,
  updateVideo,
  deleteVideo
};

const Event = require('../models/Event');
const fs = require('fs');
const path = require('path');

// @desc    Get all events
// @route   GET /api/events
// @access  Public
const getEvents = async (req, res) => {
  try {
    console.log('Fetching events from DB...');
    const events = await Event.find({}).sort({ date: -1 });
    console.log(`Fetched ${events.length} events successfully.`);
    res.json(events);
  } catch (error) {
    console.error('Error fetching events:', error);
    res.status(500).json({ message: 'Server error fetching events', error: error.message });
  }
};

// @desc    Get single event
// @route   GET /api/events/:id
// @access  Public
const getEventById = async (req, res) => {
  const event = await Event.findById(req.params.id);

  if (event) {
    res.json(event);
  } else {
    res.status(404).json({ message: 'Event not found' });
  }
};

// @desc    Create an event
// @route   POST /api/events
// @access  Private/Admin
const createEvent = async (req, res) => {
  const { title, date, category, description, imageUrl, location, isPublished } = req.body;
  
  let imagePath = '';
  if (req.file) {
    imagePath = `/uploads/events/${req.file.filename}`;
  }

  const event = new Event({
    title,
    date,
    category,
    description,
    imageUrl: imageUrl || '',
    imagePath,
    location: location || '',
    isPublished: isPublished === undefined ? true : isPublished,
  });

  const createdEvent = await event.save();
  res.status(201).json(createdEvent);
};

// @desc    Update an event
// @route   PUT /api/events/:id
// @access  Private/Admin
const updateEvent = async (req, res) => {
  const { title, date, category, description, imageUrl, location, isPublished } = req.body;

  const event = await Event.findById(req.params.id);

  if (event) {
    event.title = title || event.title;
    event.date = date || event.date;
    event.category = category || event.category;
    event.description = description || event.description;
    event.imageUrl = imageUrl !== undefined ? imageUrl : event.imageUrl;
    event.location = location !== undefined ? location : event.location;
    event.isPublished = isPublished !== undefined ? isPublished : event.isPublished;

    if (req.file) {
      // Remove old file if exists
      if (event.imagePath) {
        const oldPath = path.join(__dirname, '..', event.imagePath);
        if (fs.existsSync(oldPath)) fs.unlinkSync(oldPath);
      }
      event.imagePath = `/uploads/events/${req.file.filename}`;
    }

    const updatedEvent = await event.save();
    res.json(updatedEvent);
  } else {
    res.status(404).json({ message: 'Event not found' });
  }
};

// @desc    Delete an event
// @route   DELETE /api/events/:id
// @access  Private/Admin
const deleteEvent = async (req, res) => {
  const event = await Event.findById(req.params.id);

  if (event) {
    if (event.imagePath) {
      const filePath = path.join(__dirname, '..', event.imagePath);
      if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
    }
    
    await event.deleteOne();
    res.json({ message: 'Event removed' });
  } else {
    res.status(404).json({ message: 'Event not found' });
  }
};

module.exports = {
  getEvents,
  getEventById,
  createEvent,
  updateEvent,
  deleteEvent,
};

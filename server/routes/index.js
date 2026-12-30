const express = require('express');
const router = express.Router();

const authRoutes = require('./authRoutes');
const eventRoutes = require('./eventRoutes');
const galleryRoutes = require('./galleryRoutes');
const teamRoutes = require('./teamRoutes');
const achievementRoutes = require('./achievementRoutes');
const suggestionRoutes = require('./suggestionRoutes');
const spotlightRoutes = require('./spotlightRoutes');
const projectRoutes = require('./projectRoutes');
const userRoutes = require('./userRoutes');
const dashboardRoutes = require('./dashboardRoutes');
const videoRoutes = require('./videoRoutes');
const featureRoutes = require('./featureRoutes');
const placedSeniorRoutes = require('./placedSeniorRoutes');

router.use('/auth', authRoutes);
router.use('/events', eventRoutes);
router.use('/gallery', galleryRoutes);
router.use('/team', teamRoutes);
router.use('/achievements', achievementRoutes);
router.use('/suggestions', suggestionRoutes);
router.use('/spotlight', spotlightRoutes);
router.use('/projects', projectRoutes);
router.use('/users', userRoutes);
router.use('/dashboard', dashboardRoutes);
router.use('/videos', videoRoutes);
router.use('/features', featureRoutes);
router.use('/placed-seniors', placedSeniorRoutes);

module.exports = router;

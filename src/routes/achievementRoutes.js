const express = require('express');
const router = express.Router();
const achievementController = require('../controllers/achievementController');
const authMiddleware = require('../middleware/authMiddleware');

router.use(authMiddleware); // Protect all achievement routes

router.post('/add', achievementController.uploadMiddleware, achievementController.addAchievement);
router.get('/', achievementController.getAchievements);
router.get('/summary', achievementController.getSummary);
router.get('/download/:id', achievementController.downloadCertificate);
router.delete('/:id', achievementController.deleteAchievement);

module.exports = router;

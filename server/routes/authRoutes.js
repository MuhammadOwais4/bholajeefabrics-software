const express = require('express');
const router = express.Router();
const { signup, login, getUsers, refreshToken, changePassword } = require('./controllers/authController');
const { verifyToken, requireRole } = require('../middleware/authMiddleware');

// Public routes
router.post('/signup', signup);
router.post('/login', login);
router.post('/refresh-token', refreshToken); 

// Protected routes
router.get('/users', verifyToken, requireRole('admin', 'developer'), getUsers);
router.post('/change-password', verifyToken, changePassword);

module.exports = router;
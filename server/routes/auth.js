const express = require('express');
const router = express.Router();
const { login, forgotPassword, resetPassword, verifyResetToken } = require('../controllers/authController');

router.post('/login', login);
router.post('/forgot-password', forgotPassword);
router.post('/reset-password', resetPassword);
router.get('/verify-token', verifyResetToken);

module.exports = router;

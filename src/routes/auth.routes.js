const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const { login, selectRole, me } = require('../controllers/auth.controller');
const { authenticate, requireRole } = require('../middlewares/auth.middleware');
const { handleValidation } = require('../middlewares/error.middleware');

router.post(
  '/login',
  [
    body('username').notEmpty().withMessage('Username wajib diisi.'),
    body('password').notEmpty().withMessage('Password wajib diisi.'),
  ],
  handleValidation,
  login
);

router.post(
  '/select-role',
  authenticate,
  [body('role_id').isInt({ min: 1 }).withMessage('role_id harus berupa angka valid.')],
  handleValidation,
  selectRole
);

router.get('/me', authenticate, requireRole, me);

module.exports = router;

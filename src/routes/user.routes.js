const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const {
  getAllUsers, getUserById, createUser, updateUser,
  changePassword, deleteUser, assignRolesToUser,
} = require('../controllers/user.controller');
const { authenticate, requireRole, authorize } = require('../middlewares/auth.middleware');
const { handleValidation } = require('../middlewares/error.middleware');

router.use(authenticate, requireRole, authorize('Admin'));

router.get('/',    getAllUsers);
router.get('/:id', getUserById);

router.post(
  '/',
  [
    body('username').notEmpty().withMessage('Username wajib diisi.'),
    body('password').isLength({ min: 6 }).withMessage('Password minimal 6 karakter.'),
    body('full_name').notEmpty().withMessage('Nama lengkap wajib diisi.'),
  ],
  handleValidation,
  createUser
);

router.put(
  '/:id',
  [body('full_name').notEmpty().withMessage('Nama lengkap wajib diisi.')],
  handleValidation,
  updateUser
);

router.put(
  '/:id/password',
  [body('new_password').isLength({ min: 6 }).withMessage('Password minimal 6 karakter.')],
  handleValidation,
  changePassword
);

router.delete('/:id', deleteUser);

router.post(
  '/:id/roles',
  [body('role_ids').isArray({ min: 0 }).withMessage('role_ids harus berupa array.')],
  handleValidation,
  assignRolesToUser
);

module.exports = router;

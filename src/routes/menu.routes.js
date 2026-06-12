const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const {
  getAllMenus, getFlatMenus, getMenuById,
  createMenu, updateMenu, deleteMenu, getMyMenus,
} = require('../controllers/menu.controller');
const { authenticate, requireRole, authorize } = require('../middlewares/auth.middleware');
const { handleValidation } = require('../middlewares/error.middleware');

router.use(authenticate, requireRole);

router.get('/my-menus', getMyMenus);

router.get('/flat', authorize('Admin'), getFlatMenus);

router.get('/',      authorize('Admin'), getAllMenus);
router.get('/:id',   authorize('Admin'), getMenuById);

router.post(
  '/',
  authorize('Admin'),
  [body('name').notEmpty().withMessage('Nama menu wajib diisi.')],
  handleValidation,
  createMenu
);

router.put(
  '/:id',
  authorize('Admin'),
  [body('name').notEmpty().withMessage('Nama menu wajib diisi.')],
  handleValidation,
  updateMenu
);

router.delete('/:id', authorize('Admin'), deleteMenu);

module.exports = router;

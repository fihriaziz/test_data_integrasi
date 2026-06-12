const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const {
  getAllRoles, getRoleById, createRole, updateRole, deleteRole,
  getRoleMenus, assignMenusToRole, addMenusToRole, removeMenuFromRole,
} = require('../controllers/role.controller');
const { authenticate, requireRole, authorize } = require('../middlewares/auth.middleware');
const { handleValidation } = require('../middlewares/error.middleware');

router.use(authenticate, requireRole, authorize('Admin'));

router.get('/',    getAllRoles);
router.get('/:id', getRoleById);

router.post(
  '/',
  [body('name').notEmpty().withMessage('Nama role wajib diisi.')],
  handleValidation,
  createRole
);

router.put(
  '/:id',
  [body('name').notEmpty().withMessage('Nama role wajib diisi.')],
  handleValidation,
  updateRole
);

router.delete('/:id', deleteRole);

router.get('/:id/menus',                  getRoleMenus);
router.post('/:id/menus',                 assignMenusToRole);   // replace all
router.post('/:id/menus/add',             addMenusToRole);      // tambah
router.delete('/:id/menus/:menuId',       removeMenuFromRole);  // cabut satu

module.exports = router;

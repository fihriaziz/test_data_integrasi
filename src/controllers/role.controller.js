const pool = require('../config/database');

const getAllRoles = async (req, res, next) => {
  try {
    const [rows] = await pool.query(`
      SELECT r.id, r.name, r.description, r.is_active, r.created_at,
             COUNT(ur.user_id) AS total_users
      FROM roles r
      LEFT JOIN user_roles ur ON ur.role_id = r.id
      GROUP BY r.id ORDER BY r.id
    `);
    res.json({ success: true, data: rows });
  } catch (err) { next(err); }
};

const getRoleById = async (req, res, next) => {
  try {
    const [rows] = await pool.query(
      `SELECT id, name, description, is_active, created_at, updated_at FROM roles WHERE id = ?`,
      [req.params.id]
    );
    if (!rows.length) return res.status(404).json({ success: false, message: 'Role tidak ditemukan.' });
    res.json({ success: true, data: rows[0] });
  } catch (err) { next(err); }
};

const createRole = async (req, res, next) => {
  try {
    const { name, description } = req.body;
    const [result] = await pool.query(
      `INSERT INTO roles (name, description) VALUES (?, ?)`, [name, description]
    );
    const [rows] = await pool.query(`SELECT * FROM roles WHERE id = ?`, [result.insertId]);
    res.status(201).json({ success: true, message: 'Role berhasil dibuat.', data: rows[0] });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') return res.status(409).json({ success: false, message: `Role '${req.body.name}' sudah ada.` });
    next(err);
  }
};

const updateRole = async (req, res, next) => {
  try {
    const { name, description, is_active } = req.body;
    const [result] = await pool.query(
      `UPDATE roles SET name=?, description=?, is_active=? WHERE id=?`,
      [name, description, is_active, req.params.id]
    );
    if (!result.affectedRows) return res.status(404).json({ success: false, message: 'Role tidak ditemukan.' });
    const [rows] = await pool.query(`SELECT * FROM roles WHERE id = ?`, [req.params.id]);
    res.json({ success: true, message: 'Role berhasil diperbarui.', data: rows[0] });
  } catch (err) { next(err); }
};

const deleteRole = async (req, res, next) => {
  try {
    const [rows] = await pool.query(`SELECT id, name FROM roles WHERE id = ?`, [req.params.id]);
    if (!rows.length) return res.status(404).json({ success: false, message: 'Role tidak ditemukan.' });
    await pool.query(`DELETE FROM roles WHERE id = ?`, [req.params.id]);
    res.json({ success: true, message: `Role '${rows[0].name}' berhasil dihapus.` });
  } catch (err) { next(err); }
};

const getRoleMenus = async (req, res, next) => {
  try {
    const [role] = await pool.query(`SELECT id, name FROM roles WHERE id = ?`, [req.params.id]);
    if (!role.length) return res.status(404).json({ success: false, message: 'Role tidak ditemukan.' });

    const [rows] = await pool.query(`
      SELECT m.id, m.parent_id, m.name, m.path, m.icon, m.order_index
      FROM menus m JOIN role_menus rm ON rm.menu_id = m.id
      WHERE rm.role_id = ? AND m.is_active = 1
      ORDER BY m.order_index, m.id
    `, [req.params.id]);

    const buildTree = (menus, parentId = null) =>
      menus.filter(m => m.parent_id === parentId).sort((a, b) => a.order_index - b.order_index)
        .map(m => ({ ...m, children: buildTree(menus, m.id) }));

    res.json({ success: true, role: role[0], data: buildTree(rows) });
  } catch (err) { next(err); }
};

const assignMenusToRole = async (req, res, next) => {
  const conn = await pool.getConnection();
  try {
    const { menu_ids } = req.body;
    const roleId = req.params.id;

    const [role] = await conn.query(`SELECT id, name FROM roles WHERE id = ?`, [roleId]);
    if (!role.length) return res.status(404).json({ success: false, message: 'Role tidak ditemukan.' });

    await conn.beginTransaction();
    await conn.query(`DELETE FROM role_menus WHERE role_id = ?`, [roleId]);

    if (menu_ids && menu_ids.length > 0) {
      for (const menuId of menu_ids) {
        await conn.query(`INSERT IGNORE INTO role_menus (role_id, menu_id) VALUES (?, ?)`, [roleId, menuId]);
      }
    }

    await conn.commit();
    res.json({ success: true, message: `Menu untuk role '${role[0].name}' berhasil diperbarui.`, total_menus_assigned: menu_ids?.length || 0 });
  } catch (err) {
    await conn.rollback();
    next(err);
  } finally { conn.release(); }
};

const addMenusToRole = async (req, res, next) => {
  try {
    const { menu_ids } = req.body;
    for (const menuId of menu_ids) {
      await pool.query(`INSERT IGNORE INTO role_menus (role_id, menu_id) VALUES (?, ?)`, [req.params.id, menuId]);
    }
    res.json({ success: true, message: 'Menu berhasil ditambahkan ke role.' });
  } catch (err) { next(err); }
};

const removeMenuFromRole = async (req, res, next) => {
  try {
    const [result] = await pool.query(
      `DELETE FROM role_menus WHERE role_id = ? AND menu_id = ?`,
      [req.params.id, req.params.menuId]
    );
    if (!result.affectedRows) return res.status(404).json({ success: false, message: 'Akses menu tidak ditemukan untuk role ini.' });
    res.json({ success: true, message: 'Menu berhasil dicabut dari role.' });
  } catch (err) { next(err); }
};

module.exports = { getAllRoles, getRoleById, createRole, updateRole, deleteRole, getRoleMenus, assignMenusToRole, addMenusToRole, removeMenuFromRole };

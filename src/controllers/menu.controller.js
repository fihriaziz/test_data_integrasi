const pool = require('../config/database');

const buildMenuTree = (menus, parentId = null) =>
  menus
    .filter(m => m.parent_id === parentId)
    .sort((a, b) => a.order_index - b.order_index)
    .map(m => ({ ...m, children: buildMenuTree(menus, m.id) }));

const getAllMenus = async (req, res, next) => {
  try {
    const [rows] = await pool.query(
      `SELECT id, parent_id, name, path, icon, order_index, is_active, created_at FROM menus ORDER BY order_index, id`
    );
    res.json({ success: true, data: buildMenuTree(rows) });
  } catch (err) { next(err); }
};

const getFlatMenus = async (req, res, next) => {
  try {
    const [rows] = await pool.query(`
      SELECT m.id, m.parent_id, p.name AS parent_name,
             m.name, m.path, m.icon, m.order_index, m.is_active
      FROM menus m
      LEFT JOIN menus p ON p.id = m.parent_id
      ORDER BY m.order_index, m.id
    `);
    res.json({ success: true, data: rows });
  } catch (err) { next(err); }
};

const getMenuById = async (req, res, next) => {
  try {
    const [rows] = await pool.query(
      `SELECT id, parent_id, name, path, icon, order_index, is_active, created_at, updated_at FROM menus WHERE id = ?`,
      [req.params.id]
    );
    if (!rows.length) return res.status(404).json({ success: false, message: 'Menu tidak ditemukan.' });
    res.json({ success: true, data: rows[0] });
  } catch (err) { next(err); }
};

const createMenu = async (req, res, next) => {
  try {
    const { parent_id, name, path, icon, order_index = 0 } = req.body;

    if (parent_id) {
      const [check] = await pool.query(`SELECT id FROM menus WHERE id = ?`, [parent_id]);
      if (!check.length) return res.status(400).json({ success: false, message: 'Parent menu tidak ditemukan.' });
    }

    const [result] = await pool.query(
      `INSERT INTO menus (parent_id, name, path, icon, order_index) VALUES (?, ?, ?, ?, ?)`,
      [parent_id || null, name, path, icon, order_index]
    );

    const [rows] = await pool.query(`SELECT * FROM menus WHERE id = ?`, [result.insertId]);
    res.status(201).json({ success: true, message: 'Menu berhasil ditambahkan.', data: rows[0] });
  } catch (err) { next(err); }
};

const updateMenu = async (req, res, next) => {
  try {
    const { parent_id, name, path, icon, order_index, is_active } = req.body;
    const menuId = req.params.id;

    if (parent_id && parseInt(parent_id) === parseInt(menuId)) {
      return res.status(400).json({ success: false, message: 'Menu tidak bisa menjadi parent dirinya sendiri.' });
    }

    const [result] = await pool.query(`
      UPDATE menus SET parent_id=?, name=?, path=?, icon=?, order_index=?, is_active=? WHERE id=?
    `, [parent_id || null, name, path, icon, order_index, is_active, menuId]);

    if (!result.affectedRows) return res.status(404).json({ success: false, message: 'Menu tidak ditemukan.' });

    const [rows] = await pool.query(`SELECT * FROM menus WHERE id = ?`, [menuId]);
    res.json({ success: true, message: 'Menu berhasil diperbarui.', data: rows[0] });
  } catch (err) { next(err); }
};

const deleteMenu = async (req, res, next) => {
  try {
    const [rows] = await pool.query(`SELECT id, name FROM menus WHERE id = ?`, [req.params.id]);
    if (!rows.length) return res.status(404).json({ success: false, message: 'Menu tidak ditemukan.' });

    await pool.query(`DELETE FROM menus WHERE id = ?`, [req.params.id]);
    res.json({ success: true, message: `Menu '${rows[0].name}' berhasil dihapus.` });
  } catch (err) { next(err); }
};

const getMyMenus = async (req, res, next) => {
  try {
    const [rows] = await pool.query(`
      SELECT m.id, m.parent_id, m.name, m.path, m.icon, m.order_index
      FROM menus m
      JOIN role_menus rm ON rm.menu_id = m.id
      WHERE rm.role_id = ? AND m.is_active = 1
      ORDER BY m.order_index, m.id
    `, [req.user.role_id]);

    res.json({
      success: true,
      role: { id: req.user.role_id, name: req.user.role_name },
      data: buildMenuTree(rows),
    });
  } catch (err) { next(err); }
};

module.exports = { getAllMenus, getFlatMenus, getMenuById, createMenu, updateMenu, deleteMenu, getMyMenus };

const pool = require('../config/database');
const bcrypt = require('bcryptjs');

const getAllUsers = async (req, res, next) => {
  try {
    const [rows] = await pool.query(`
      SELECT u.id, u.username, u.full_name, u.email, u.is_active, u.created_at,
             r.id AS role_id, r.name AS role_name
      FROM users u
      LEFT JOIN user_roles ur ON ur.user_id = u.id
      LEFT JOIN roles r ON r.id = ur.role_id
      ORDER BY u.id
    `);

    const usersMap = {};
    for (const row of rows) {
      if (!usersMap[row.id]) {
        usersMap[row.id] = { id: row.id, username: row.username, full_name: row.full_name, email: row.email, is_active: row.is_active, created_at: row.created_at, roles: [] };
      }
      if (row.role_id) usersMap[row.id].roles.push({ id: row.role_id, name: row.role_name });
    }

    res.json({ success: true, data: Object.values(usersMap) });
  } catch (err) { next(err); }
};

const getUserById = async (req, res, next) => {
  try {
    const [rows] = await pool.query(`
      SELECT u.id, u.username, u.full_name, u.email, u.is_active, u.created_at,
             r.id AS role_id, r.name AS role_name
      FROM users u
      LEFT JOIN user_roles ur ON ur.user_id = u.id
      LEFT JOIN roles r ON r.id = ur.role_id
      WHERE u.id = ?
    `, [req.params.id]);

    if (!rows.length) return res.status(404).json({ success: false, message: 'User tidak ditemukan.' });

    const user = { ...rows[0], roles: [] };
    delete user.role_id; delete user.role_name;
    for (const row of rows) {
      if (row.role_id) user.roles.push({ id: row.role_id, name: row.role_name });
    }

    res.json({ success: true, data: user });
  } catch (err) { next(err); }
};

const createUser = async (req, res, next) => {
  const conn = await pool.getConnection();
  try {
    const { username, password, full_name, email, role_ids = [] } = req.body;
    const hash = await bcrypt.hash(password, 10);

    await conn.beginTransaction();

    const [result] = await conn.query(
      `INSERT INTO users (username, password, full_name, email) VALUES (?, ?, ?, ?)`,
      [username, hash, full_name, email]
    );

    for (const roleId of role_ids) {
      await conn.query(`INSERT IGNORE INTO user_roles (user_id, role_id) VALUES (?, ?)`, [result.insertId, roleId]);
    }

    await conn.commit();

    const [rows] = await pool.query(`SELECT id, username, full_name, email FROM users WHERE id = ?`, [result.insertId]);
    res.status(201).json({ success: true, message: 'User berhasil dibuat.', data: rows[0] });
  } catch (err) {
    await conn.rollback();
    if (err.code === 'ER_DUP_ENTRY') return res.status(409).json({ success: false, message: 'Username atau email sudah digunakan.' });
    next(err);
  } finally { conn.release(); }
};

const updateUser = async (req, res, next) => {
  try {
    const { full_name, email, is_active } = req.body;
    const [result] = await pool.query(
      `UPDATE users SET full_name=?, email=?, is_active=? WHERE id=?`,
      [full_name, email, is_active, req.params.id]
    );
    if (!result.affectedRows) return res.status(404).json({ success: false, message: 'User tidak ditemukan.' });
    const [rows] = await pool.query(`SELECT id, username, full_name, email, is_active FROM users WHERE id = ?`, [req.params.id]);
    res.json({ success: true, message: 'User berhasil diperbarui.', data: rows[0] });
  } catch (err) { next(err); }
};

const changePassword = async (req, res, next) => {
  try {
    const hash = await bcrypt.hash(req.body.new_password, 10);
    const [result] = await pool.query(`UPDATE users SET password=? WHERE id=?`, [hash, req.params.id]);
    if (!result.affectedRows) return res.status(404).json({ success: false, message: 'User tidak ditemukan.' });
    res.json({ success: true, message: 'Password berhasil diubah.' });
  } catch (err) { next(err); }
};

const deleteUser = async (req, res, next) => {
  try {
    const [rows] = await pool.query(`SELECT id, username FROM users WHERE id = ?`, [req.params.id]);
    if (!rows.length) return res.status(404).json({ success: false, message: 'User tidak ditemukan.' });
    await pool.query(`DELETE FROM users WHERE id = ?`, [req.params.id]);
    res.json({ success: true, message: `User '${rows[0].username}' berhasil dihapus.` });
  } catch (err) { next(err); }
};

const assignRolesToUser = async (req, res, next) => {
  const conn = await pool.getConnection();
  try {
    const { role_ids } = req.body;
    const userId = req.params.id;

    const [user] = await conn.query(`SELECT id, username FROM users WHERE id = ?`, [userId]);
    if (!user.length) return res.status(404).json({ success: false, message: 'User tidak ditemukan.' });

    await conn.beginTransaction();
    await conn.query(`DELETE FROM user_roles WHERE user_id = ?`, [userId]);

    if (role_ids && role_ids.length > 0) {
      for (const roleId of role_ids) {
        await conn.query(`INSERT IGNORE INTO user_roles (user_id, role_id) VALUES (?, ?)`, [userId, roleId]);
      }
    }

    await conn.commit();
    res.json({ success: true, message: `Role untuk user '${user[0].username}' berhasil diperbarui.`, total_roles_assigned: role_ids?.length || 0 });
  } catch (err) {
    await conn.rollback();
    next(err);
  } finally { conn.release(); }
};

module.exports = { getAllUsers, getUserById, createUser, updateUser, changePassword, deleteUser, assignRolesToUser };

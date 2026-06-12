const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../config/database');

const login = async (req, res, next) => {
  try {
    const { username, password } = req.body;

    const [rows] = await pool.query(`
      SELECT
        u.id, u.username, u.full_name, u.email, u.password, u.is_active,
        r.id   AS role_id,
        r.name AS role_name
      FROM users u
      LEFT JOIN user_roles ur ON ur.user_id = u.id
      LEFT JOIN roles r ON r.id = ur.role_id AND r.is_active = 1
      WHERE u.username = ?
    `, [username]);

    if (!rows.length) {
      return res.status(401).json({ success: false, message: 'Username atau password salah.' });
    }

    const user = rows[0];

    if (!user.is_active) {
      return res.status(403).json({ success: false, message: 'Akun Anda tidak aktif. Hubungi administrator.' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Username atau password salah.' });
    }

    const roles = rows
      .filter(r => r.role_id !== null)
      .map(r => ({ id: r.role_id, name: r.role_name }));

    const userInfo = {
      id:        user.id,
      username:  user.username,
      full_name: user.full_name,
      email:     user.email,
    };

    if (roles.length === 1) {
      const token = jwt.sign(
        { user_id: user.id, username: user.username, full_name: user.full_name,
          role_id: roles[0].id, role_name: roles[0].name },
        process.env.JWT_SECRET,
        { expiresIn: process.env.JWT_ROLE_EXPIRES_IN || '8h' }
      );
      return res.json({
        success: true,
        message: 'Login berhasil.',
        requires_role_selection: false,
        token,
        user: { ...userInfo, role: roles[0] },
      });
    }

    const preToken = jwt.sign(
      { user_id: user.id, username: user.username, full_name: user.full_name },
      process.env.JWT_SECRET,
      { expiresIn: '15m' }
    );

    return res.json({
      success: true,
      message: 'Login berhasil. Silakan pilih role.',
      requires_role_selection: true,
      pre_token: preToken,
      available_roles: roles,
      user: userInfo,
    });
  } catch (err) {
    next(err);
  }
};

const selectRole = async (req, res, next) => {
  try {
    const { role_id } = req.body;
    const userId = req.user.user_id;

    const [rows] = await pool.query(`
      SELECT r.id, r.name
      FROM user_roles ur
      JOIN roles r ON r.id = ur.role_id
      WHERE ur.user_id = ? AND ur.role_id = ? AND r.is_active = 1
    `, [userId, role_id]);

    if (!rows.length) {
      return res.status(403).json({ success: false, message: 'Role tidak valid atau tidak terdaftar untuk user ini.' });
    }

    const role = rows[0];
    const token = jwt.sign(
      { user_id: userId, username: req.user.username, full_name: req.user.full_name,
        role_id: role.id, role_name: role.name },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_ROLE_EXPIRES_IN || '8h' }
    );

    res.json({ success: true, message: `Role '${role.name}' berhasil dipilih.`, token, role });
  } catch (err) {
    next(err);
  }
};

const me = async (req, res, next) => {
  try {
    const [rows] = await pool.query(
      `SELECT id, username, full_name, email, is_active, created_at FROM users WHERE id = ?`,
      [req.user.user_id]
    );
    if (!rows.length) {
      return res.status(404).json({ success: false, message: 'User tidak ditemukan.' });
    }
    res.json({
      success: true,
      data: { ...rows[0], current_role: { id: req.user.role_id, name: req.user.role_name } },
    });
  } catch (err) {
    next(err);
  }
};

module.exports = { login, selectRole, me };

const jwt = require('jsonwebtoken');

const authenticate = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({
      success: false,
      message: 'Access denied. Token tidak ditemukan.',
    });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;
    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({
        success: false,
        message: 'Token sudah kadaluarsa. Silakan login kembali.',
      });
    }
    return res.status(403).json({
      success: false,
      message: 'Token tidak valid.',
    });
  }
};

const requireRole = (req, res, next) => {
  if (!req.user || !req.user.role_id) {
    return res.status(403).json({
      success: false,
      message: 'Anda belum memilih role. Gunakan endpoint /auth/select-role terlebih dahulu.',
    });
  }
  next();
};

const authorize = (...roleNames) => {
  return (req, res, next) => {
    if (!req.user || !req.user.role_name) {
      return res.status(403).json({
        success: false,
        message: 'Akses ditolak. Role tidak ditemukan.',
      });
    }
    if (!roleNames.includes(req.user.role_name)) {
      return res.status(403).json({
        success: false,
        message: `Akses ditolak. Role '${req.user.role_name}' tidak memiliki izin.`,
      });
    }
    next();
  };
};

module.exports = { authenticate, requireRole, authorize };

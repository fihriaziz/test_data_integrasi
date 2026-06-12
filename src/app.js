require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');

const authRoutes = require('./routes/auth.routes');
const menuRoutes = require('./routes/menu.routes');
const roleRoutes = require('./routes/role.routes');
const userRoutes = require('./routes/user.routes');
const { errorHandler, notFound } = require('./middlewares/error.middleware');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.get('/', (req, res) => {
  res.json({
    success: true,
    app:     'Login & Management Access API',
    version: '1.0.0',
    author:  'PT Data Integrasi Inovasi',
    docs:    '/api/health',
  });
});

app.get('/api/health', (req, res) => {
  res.json({
    success:   true,
    status:    'OK',
    timestamp: new Date().toISOString(),
    endpoints: {
      auth:  '/api/auth',
      menus: '/api/menus',
      roles: '/api/roles',
      users: '/api/users',
    },
  });
});

app.use('/api/auth',  authRoutes);
app.use('/api/menus', menuRoutes);
app.use('/api/roles', roleRoutes);
app.use('/api/users', userRoutes);

app.use(notFound);
app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`\n🚀 Server berjalan di http://localhost:${PORT}`);
  console.log(`📋 Health check  : http://localhost:${PORT}/api/health`);
  console.log(`🔐 Auth endpoint : http://localhost:${PORT}/api/auth/login\n`);
});

module.exports = app;

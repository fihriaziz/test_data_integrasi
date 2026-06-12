const pool = require('../config/database');

const createTables = async () => {
  const conn = await pool.getConnection();

  try {
    await conn.beginTransaction();

    // users
    await conn.query(`
      CREATE TABLE IF NOT EXISTS users (
        id         INT AUTO_INCREMENT PRIMARY KEY,
        username   VARCHAR(100) UNIQUE NOT NULL,
        password   VARCHAR(255) NOT NULL,
        full_name  VARCHAR(150) NOT NULL,
        email      VARCHAR(150) UNIQUE,
        is_active  TINYINT(1) DEFAULT 1,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    `);

    // roles
    await conn.query(`
      CREATE TABLE IF NOT EXISTS roles (
        id          INT AUTO_INCREMENT PRIMARY KEY,
        name        VARCHAR(100) UNIQUE NOT NULL,
        description TEXT,
        is_active   TINYINT(1) DEFAULT 1,
        created_at  DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at  DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    `);

    // user_roles
    await conn.query(`
      CREATE TABLE IF NOT EXISTS user_roles (
        id         INT AUTO_INCREMENT PRIMARY KEY,
        user_id    INT NOT NULL,
        role_id    INT NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        UNIQUE KEY uq_user_role (user_id, role_id),
        FOREIGN KEY (user_id) REFERENCES users(id)  ON DELETE CASCADE,
        FOREIGN KEY (role_id) REFERENCES roles(id)  ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    `);

    // 4. menus
    await conn.query(`
      CREATE TABLE IF NOT EXISTS menus (
        id          INT AUTO_INCREMENT PRIMARY KEY,
        parent_id   INT DEFAULT NULL,
        name        VARCHAR(150) NOT NULL,
        path        VARCHAR(255),
        icon        VARCHAR(100),
        order_index INT DEFAULT 0,
        is_active   TINYINT(1) DEFAULT 1,
        created_at  DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at  DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (parent_id) REFERENCES menus(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    `);

    // 5. role_menus
    await conn.query(`
      CREATE TABLE IF NOT EXISTS role_menus (
        id         INT AUTO_INCREMENT PRIMARY KEY,
        role_id    INT NOT NULL,
        menu_id    INT NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        UNIQUE KEY uq_role_menu (role_id, menu_id),
        FOREIGN KEY (role_id) REFERENCES roles(id)  ON DELETE CASCADE,
        FOREIGN KEY (menu_id) REFERENCES menus(id)  ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    `);

    await conn.commit();
    console.log('Semua tabel berhasil dibuat');
  } catch (err) {
    await conn.rollback();
    console.error('Error', err.message);
    throw err;
  } finally {
    conn.release();
  }
};

createTables()
  .then(() => { console.log('Migration complete.'); process.exit(0); })
  .catch(err => { console.error(err); process.exit(1); });

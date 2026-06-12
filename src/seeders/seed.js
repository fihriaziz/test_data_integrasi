const pool = require('../config/database');
const bcrypt = require('bcryptjs');

const seed = async () => {
  const conn = await pool.getConnection();

  try {
    await conn.beginTransaction();

    await conn.query(`
      INSERT IGNORE INTO roles (name, description) VALUES
        ('Admin',   'Administrator sistem'),
        ('Manager', 'Manajer operasional'),
        ('Staff',   'Karyawan umum')
    `);

    const [roles] = await conn.query(`SELECT id, name FROM roles`);
    const roleMap = Object.fromEntries(roles.map(r => [r.name, r.id]));
    console.log('Roles:', roleMap);

    const passwordHash = await bcrypt.hash('password123', 10);

    await conn.query(`
      INSERT IGNORE INTO users (username, password, full_name, email) VALUES
        ('admin',   ?, 'Administrator',  'admin@company.com'),
        ('manager', ?, 'Budi Santoso',   'budi@company.com'),
        ('staff1',  ?, 'Citra Dewi',     'citra@company.com'),
        ('multi',   ?, 'Dual Role User', 'dual@company.com')
    `, [passwordHash, passwordHash, passwordHash, passwordHash]);

    const [users] = await conn.query(`SELECT id, username FROM users`);
    const userMap = Object.fromEntries(users.map(u => [u.username, u.id]));
    console.log('Users:', userMap);

    const userRoleData = [
      [userMap['admin'],   roleMap['Admin']],
      [userMap['manager'], roleMap['Manager']],
      [userMap['staff1'],  roleMap['Staff']],
      [userMap['multi'],   roleMap['Admin']],
      [userMap['multi'],   roleMap['Manager']],
    ];

    for (const [uid, rid] of userRoleData) {
      if (uid && rid) {
        await conn.query(
          `INSERT IGNORE INTO user_roles (user_id, role_id) VALUES (?, ?)`,
          [uid, rid]
        );
      }
    }

    const insertMenu = async (name, parentId, path, orderIndex) => {
      const [existing] = await conn.query(
        parentId === null
          ? `SELECT id FROM menus WHERE name = ? AND parent_id IS NULL`
          : `SELECT id FROM menus WHERE name = ? AND parent_id = ?`,
        parentId === null ? [name] : [name, parentId]
      );
      if (existing.length > 0) return existing[0].id;

      const [result] = await conn.query(
        `INSERT INTO menus (name, parent_id, path, order_index) VALUES (?, ?, ?, ?)`,
        [name, parentId, path, orderIndex]
      );
      return result.insertId;
    };

    const m1 = await insertMenu('Menu 1', null, '/menu-1', 1);
    const m2 = await insertMenu('Menu 2', null, '/menu-2', 2);
    const m3 = await insertMenu('Menu 3', null, '/menu-3', 3);

    const m11 = await insertMenu('Menu 1.1', m1, '/menu-1/1-1', 1);
    const m12 = await insertMenu('Menu 1.2', m1, '/menu-1/1-2', 2);
    const m13 = await insertMenu('Menu 1.3', m1, '/menu-1/1-3', 3);


    await insertMenu('Menu 1.2.1', m12, '/menu-1/1-2/1-2-1', 1);
    await insertMenu('Menu 1.2.2', m12, '/menu-1/1-2/1-2-2', 2);

    await insertMenu('Menu 1.3.1', m13, '/menu-1/1-3/1-3-1', 1);

    const m21 = await insertMenu('Menu 2.1', m2, '/menu-2/2-1', 1);
    const m22 = await insertMenu('Menu 2.2', m2, '/menu-2/2-2', 2);
    const m23 = await insertMenu('Menu 2.3', m2, '/menu-2/2-3', 3);

    const m221 = await insertMenu('Menu 2.2.1', m22, '/menu-2/2-2/2-2-1', 1);
    const m222 = await insertMenu('Menu 2.2.2', m22, '/menu-2/2-2/2-2-2', 2);
    const m223 = await insertMenu('Menu 2.2.3', m22, '/menu-2/2-2/2-2-3', 3);

    await insertMenu('Menu 2.2.2.1', m222, '/menu-2/2-2/2-2-2/2-2-2-1', 1);
    await insertMenu('Menu 2.2.2.2', m222, '/menu-2/2-2/2-2-2/2-2-2-2', 2);

    await insertMenu('Menu 3.1', m3, '/menu-3/3-1', 1);
    await insertMenu('Menu 3.2', m3, '/menu-3/3-2', 2);

    const [allMenus] = await conn.query(`SELECT id FROM menus`);
    for (const menu of allMenus) {
      await conn.query(
        `INSERT IGNORE INTO role_menus (role_id, menu_id) VALUES (?, ?)`,
        [roleMap['Admin'], menu.id]
      );
    }

    const [managerMenus] = await conn.query(
      `SELECT id FROM menus WHERE name LIKE 'Menu 1%' OR name LIKE 'Menu 2%'`
    );
    for (const menu of managerMenus) {
      await conn.query(
        `INSERT IGNORE INTO role_menus (role_id, menu_id) VALUES (?, ?)`,
        [roleMap['Manager'], menu.id]
      );
    }

    const [staffMenus] = await conn.query(
      `SELECT id FROM menus WHERE name LIKE 'Menu 3%'`
    );
    for (const menu of staffMenus) {
      await conn.query(
        `INSERT IGNORE INTO role_menus (role_id, menu_id) VALUES (?, ?)`,
        [roleMap['Staff'], menu.id]
      );
    }

    await conn.commit();
    console.log('Seeder berhasil dijalankan!');
    console.log('\n📋 Test Credentials:');
    console.log('  username: admin    | password: password123 | role: Admin (single)');
    console.log('  username: manager  | password: password123 | role: Manager (single)');
    console.log('  username: staff1   | password: password123 | role: Staff (single)');
    console.log('  username: multi    | password: password123 | role: Admin + Manager (jabatan ganda)');
  } catch (err) {
    await conn.rollback();
    console.error('Error:', err.message);
    throw err;
  } finally {
    conn.release();
  }
};

seed()
  .then(() => process.exit(0))
  .catch(err => { console.error(err); process.exit(1); });

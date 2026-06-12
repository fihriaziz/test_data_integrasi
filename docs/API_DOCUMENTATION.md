# 📖 Dokumentasi API — Login & Management Access

**PT Data Integrasi Inovasi**
Stack: Node.js · Express · PostgreSQL · JWT

---

## 🗂️ Daftar Isi

1. [Setup & Instalasi](#setup)
2. [ERD Database](#erd)
3. [Auth Endpoints](#auth)
4. [Menu Endpoints](#menu)
5. [Role Endpoints](#role)
6. [User Endpoints](#user)
7. [Alur Login](#alur)
8. [Test Credentials](#credentials)

---

## 1. Setup & Instalasi <a name="setup"></a>

```bash
# 1. Clone & install
git clone <repo-url>
cd login-management
npm install

# 2. Konfigurasi environment
cp .env.example .env
# Edit .env sesuai koneksi PostgreSQL Anda

# 3. Buat database di PostgreSQL
createdb login_management

# 4. Jalankan migration
npm run migrate

# 5. Isi data awal (seed)
npm run seed

# 6. Jalankan server
npm run dev        # development (auto-reload)
npm start          # production
```

**Base URL:** `http://localhost:3000/api`

---

## 2. ERD Database <a name="erd"></a>

```
┌──────────┐       ┌────────────┐       ┌───────────┐
│  users   │──────<│ user_roles │>──────│   roles   │
├──────────┤       └────────────┘       ├───────────┤
│ id (PK)  │                            │ id (PK)   │
│ username │                            │ name      │
│ password │                            │description│
│ full_name│                            │ is_active │
│ email    │                            └─────┬─────┘
│ is_active│                                  │
└──────────┘                                  │
                                              │
                                    ┌─────────▼──────┐
                                    │  role_menus    │
                                    ├────────────────┤
                                    │ role_id (FK)   │
                                    │ menu_id (FK)   │
                                    └────────────────┘
                                              │
                                    ┌─────────▼──────┐
                                    │     menus      │
                                    ├────────────────┤
                                    │ id (PK)        │
                                    │ parent_id (FK) │◄─ self-referencing
                                    │ name           │   (unlimited level)
                                    │ path           │
                                    │ icon           │
                                    │ order_index    │
                                    │ is_active      │
                                    └────────────────┘
```

**Tabel:**
| Tabel | Keterangan |
|---|---|
| `users` | Data karyawan |
| `roles` | Jabatan / role |
| `user_roles` | Relasi many-to-many user ↔ role (jabatan ganda) |
| `menus` | Menu aplikasi, self-referencing `parent_id` untuk unlimited level |
| `role_menus` | Akses menu per role |

---

## 3. Auth Endpoints <a name="auth"></a>

### `POST /api/auth/login`

Login menggunakan username dan password.

**Request Body:**
```json
{
  "username": "admin",
  "password": "password123"
}
```

**Response — Single Role (langsung dapat token):**
```json
{
  "success": true,
  "message": "Login berhasil.",
  "requires_role_selection": false,
  "token": "<jwt_token>",
  "user": {
    "id": 1,
    "username": "admin",
    "full_name": "Administrator",
    "email": "admin@company.com",
    "role": { "id": 1, "name": "Admin" }
  }
}
```

**Response — Jabatan Ganda (perlu pilih role):**
```json
{
  "success": true,
  "message": "Login berhasil. Silakan pilih role.",
  "requires_role_selection": true,
  "pre_token": "<jwt_pre_token_15menit>",
  "available_roles": [
    { "id": 1, "name": "Admin" },
    { "id": 2, "name": "Manager" }
  ],
  "user": {
    "id": 4,
    "username": "multi",
    "full_name": "Dual Role User",
    "email": "dual@company.com"
  }
}
```

---

### `POST /api/auth/select-role`

Pilih role aktif (untuk user dengan jabatan ganda).

**Header:** `Authorization: Bearer <pre_token>`

**Request Body:**
```json
{
  "role_id": 1
}
```

**Response:**
```json
{
  "success": true,
  "message": "Role 'Admin' berhasil dipilih.",
  "token": "<jwt_token_8jam>",
  "role": { "id": 1, "name": "Admin" }
}
```

---

### `GET /api/auth/me`

Profil user yang sedang login.

**Header:** `Authorization: Bearer <token>`

**Response:**
```json
{
  "success": true,
  "data": {
    "id": 1,
    "username": "admin",
    "full_name": "Administrator",
    "email": "admin@company.com",
    "is_active": true,
    "created_at": "2025-06-01T00:00:00.000Z",
    "current_role": { "id": 1, "name": "Admin" }
  }
}
```

---

## 4. Menu Endpoints <a name="menu"></a>

> Semua endpoint membutuhkan `Authorization: Bearer <token>`.
> CRUD hanya bisa diakses oleh role **Admin**.

### `GET /api/menus/my-menus`
Menu yang dapat diakses user berdasarkan role aktif (dalam struktur tree).

**Response:**
```json
{
  "success": true,
  "role": { "id": 1, "name": "Admin" },
  "data": [
    {
      "id": 1, "parent_id": null, "name": "Menu 1", "path": "/menu-1",
      "children": [
        {
          "id": 2, "parent_id": 1, "name": "Menu 1.1", "path": "/menu-1/1-1",
          "children": []
        },
        {
          "id": 3, "parent_id": 1, "name": "Menu 1.2", "path": "/menu-1/1-2",
          "children": [
            { "id": 4, "parent_id": 3, "name": "Menu 1.2.1", "children": [] },
            { "id": 5, "parent_id": 3, "name": "Menu 1.2.2", "children": [] }
          ]
        }
      ]
    }
  ]
}
```

### `GET /api/menus` *(Admin)*
Semua menu dalam struktur tree.

### `GET /api/menus/flat` *(Admin)*
Semua menu dalam bentuk flat list (untuk UI manajemen).

### `GET /api/menus/:id` *(Admin)*
Detail satu menu.

### `POST /api/menus` *(Admin)*

**Request Body:**
```json
{
  "parent_id": 1,
  "name": "Menu Baru",
  "path": "/menu-baru",
  "icon": "icon-name",
  "order_index": 5
}
```

### `PUT /api/menus/:id` *(Admin)*

**Request Body:**
```json
{
  "parent_id": 1,
  "name": "Menu Diubah",
  "path": "/menu-diubah",
  "icon": "icon-name",
  "order_index": 3,
  "is_active": true
}
```

### `DELETE /api/menus/:id` *(Admin)*
Menghapus menu beserta semua child-nya (cascade).

---

## 5. Role Endpoints <a name="role"></a>

> Semua endpoint hanya untuk role **Admin**.

### `GET /api/roles`
Daftar semua role beserta jumlah user.

### `GET /api/roles/:id`
Detail satu role.

### `POST /api/roles`
```json
{ "name": "Supervisor", "description": "Supervisor lapangan" }
```

### `PUT /api/roles/:id`
```json
{ "name": "Supervisor", "description": "Supervisor lapangan", "is_active": true }
```

### `DELETE /api/roles/:id`

### `GET /api/roles/:id/menus`
Menu yang dimiliki role (dalam struktur tree).

### `POST /api/roles/:id/menus`
**Replace semua** menu akses role.
```json
{ "menu_ids": [1, 2, 3, 4, 5] }
```

### `POST /api/roles/:id/menus/add`
Tambah beberapa menu tanpa menghapus yang lama.
```json
{ "menu_ids": [6, 7] }
```

### `DELETE /api/roles/:id/menus/:menuId`
Cabut satu menu dari role.

---

## 6. User Endpoints <a name="user"></a>

> Semua endpoint hanya untuk role **Admin**.

### `GET /api/users`
Daftar semua user beserta role masing-masing.

### `GET /api/users/:id`

### `POST /api/users`
```json
{
  "username": "budi",
  "password": "pass123",
  "full_name": "Budi Santoso",
  "email": "budi@company.com",
  "role_ids": [2, 3]
}
```

### `PUT /api/users/:id`
```json
{ "full_name": "Budi S.", "email": "budi2@company.com", "is_active": true }
```

### `PUT /api/users/:id/password`
```json
{ "new_password": "newpass123" }
```

### `DELETE /api/users/:id`

### `POST /api/users/:id/roles`
**Replace semua** role user.
```json
{ "role_ids": [1, 3] }
```

---

## 7. Alur Login <a name="alur"></a>

```
Frontend                          Backend
   │                                 │
   │── POST /auth/login ────────────>│
   │                                 │ Cek username & password
   │                                 │ Hitung jumlah role
   │                                 │
   │   Jika 1 role:                  │
   │<── { token, user, role } ───────│ ✅ Langsung pakai token
   │                                 │
   │   Jika jabatan ganda:           │
   │<── { pre_token, available_roles}│
   │                                 │
   │   Tampilkan pilihan role        │
   │── POST /auth/select-role ──────>│ (header: pre_token)
   │<── { token, role } ────────────│ ✅ Pakai token ini
   │                                 │
   │── GET /menus/my-menus ─────────>│ (header: token)
   │<── { tree menu sesuai role } ───│
```

---

## 8. Test Credentials <a name="credentials"></a>

| Username | Password | Role | Keterangan |
|---|---|---|---|
| `admin` | `password123` | Admin | Akses semua menu |
| `manager` | `password123` | Manager | Akses Menu 1 & 2 |
| `staff1` | `password123` | Staff | Akses Menu 3 saja |
| `multi` | `password123` | Admin + Manager | **Jabatan ganda** — perlu pilih role |

---

## HTTP Status Codes

| Code | Keterangan |
|---|---|
| 200 | OK |
| 201 | Created |
| 401 | Unauthorized (token tidak ada / kadaluarsa) |
| 403 | Forbidden (role tidak punya akses) |
| 404 | Not Found |
| 409 | Conflict (data duplikat) |
| 422 | Unprocessable Entity (validasi gagal) |
| 500 | Internal Server Error |

# 🔐 Login & Management Access API

Backend Developer Test — PT Data Integrasi Inovasi

## Tech Stack
- **Runtime:** Node.js
- **Framework:** Express.js
- **Database:** PostgreSQL
- **Auth:** JWT (jsonwebtoken)
- **Security:** bcryptjs, helmet, cors

## Features
- Login dengan username & password
- Jabatan ganda: pilih role setelah login
- Menu sesuai role (struktur tree, unlimited level)
- Management Menu (CRUD + unlimited nesting)
- Management Role (CRUD + assign menu)
- Management User (CRUD + assign role)
- JWT Authentication & Authorization

## Quick Start

```bash
npm install
cp .env.example .env   # konfigurasi DB
npm run migrate        # buat tabel
npm run seed           # data dummy
npm run dev            # jalankan server
```

## Test Credentials

| Username | Password | Role |
|---|---|---|
| `admin` | `password123` | Admin (akses penuh) |
| `manager` | `password123` | Manager |
| `staff1` | `password123` | Staff |
| `multi` | `password123` | Admin + Manager (**jabatan ganda**) |

## API Documentation

Lihat [`docs/API_DOCUMENTATION.md`](docs/API_DOCUMENTATION.md) untuk dokumentasi lengkap semua endpoint.

## Struktur Project

```
src/
├── app.js                    # Entry point
├── config/
│   └── database.js           # Koneksi PostgreSQL
├── controllers/
│   ├── auth.controller.js    # Login, select-role, me
│   ├── menu.controller.js    # CRUD menu + tree builder
│   ├── role.controller.js    # CRUD role + assign menu
│   └── user.controller.js    # CRUD user + assign role
├── middlewares/
│   ├── auth.middleware.js    # JWT verify, authorize
│   └── error.middleware.js   # Validation, error handler
├── migrations/
│   └── migrate.js            # Buat semua tabel
├── routes/
│   ├── auth.routes.js
│   ├── menu.routes.js
│   ├── role.routes.js
│   └── user.routes.js
└── seeders/
    └── seed.js               # Data awal + menu dari soal
```

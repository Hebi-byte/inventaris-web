# Deployment Vercel — Inventaris Toko

Dokumentasi deployment aplikasi **Inventaris Toko** ke Vercel menggunakan repository GitHub:

- Repository: <https://github.com/Hebi-byte/inventaris-web>
- Branch production: `main`
- Database: PostgreSQL Neon

## Arsitektur

Aplikasi dipisah menjadi dua project Vercel:

```text
GitHub: Hebi-byte/inventaris-web
├── inventaris-fe/  → React + Vite → Vercel Static Deployment
└── inventaris-be/  → NestJS + Prisma → Vercel Functions
                         └── Neon PostgreSQL
```

## URL Production

| Komponen | URL |
|---|---|
| Frontend | <https://inventaris-fe-seven.vercel.app> |
| Backend | <https://inventaris-be-two.vercel.app> |
| Repository | <https://github.com/Hebi-byte/inventaris-web> |

## Project Frontend

Pengaturan Vercel project `inventaris-fe`:

| Pengaturan | Nilai |
|---|---|
| Repository | `Hebi-byte/inventaris-web` |
| Production Branch | `main` |
| Root Directory | `inventaris-fe` |
| Framework Preset | `Vite` |
| Build Command | `npm run build` |
| Output Directory | `dist` |

Environment variable production:

```text
VITE_API_URL=https://inventaris-be-two.vercel.app
```

> `VITE_API_URL` memang dapat terbaca di browser karena digunakan oleh frontend. Jangan simpan secret backend atau `DATABASE_URL` di project frontend.

## Project Backend

Pengaturan Vercel project `inventaris-be`:

| Pengaturan | Nilai |
|---|---|
| Repository | `Hebi-byte/inventaris-web` |
| Production Branch | `main` |
| Root Directory | `inventaris-be` |
| Framework Preset | `Other` |
| Build Command | `npm run build` |
| Vercel Function Entry | `api/index.ts` |

Environment variable production yang digunakan backend:

```text
DATABASE_URL
JWT_SECRET
GEMINI_API_KEY
GEMINI_BASE_URL
GEMINI_MODEL
FRONTEND_URL=https://inventaris-fe-seven.vercel.app
```

Nilai secret tidak ditulis di dokumentasi ini. Semua secret harus disimpan hanya di **Vercel Project Settings → Environment Variables**.

## Database Neon PostgreSQL

Backend menggunakan Prisma dengan provider PostgreSQL. Database production sudah dikonfigurasi melalui `DATABASE_URL` di Vercel.

Model utama:

- `users` — akun dan password hash
- `categories` — kategori produk
- `products` — data produk dan stok

Jangan menaruh connection string database di frontend, GitHub, README publik, screenshot, atau chat.

## Deployment otomatis dari GitHub

Kedua project Vercel sudah terhubung ke repository GitHub yang sama, dengan Root Directory berbeda:

- Perubahan di `inventaris-fe/` akan membangun project frontend.
- Perubahan di `inventaris-be/` akan membangun project backend.
- Push ke branch `main` menjadi production deployment.
- Pull request dapat menghasilkan preview deployment jika fitur preview Git diaktifkan.

Alur kerja:

```bash
git add .
git commit -m "jelaskan perubahan"
git push origin main
```

Setelah push, cek deployment pada tab **Deployments** di masing-masing project Vercel.

## Verifikasi production

Pengecekan yang sudah dilakukan:

- Frontend production merespons HTTP `200`.
- Backend production merespons endpoint `/categories` dengan HTTP `401 Unauthorized` ketika tidak membawa token. Ini menunjukkan function backend aktif dan guard autentikasi berjalan.
- Deployment frontend dan backend berstatus `Ready` di Vercel.
- Build lokal backend berhasil dengan `npm run build`.
- Build lokal frontend berhasil dengan `npm run build`.

## Pengujian aplikasi

1. Buka <https://inventaris-fe-seven.vercel.app>.
2. Pilih **Daftar** dan buat akun baru.
3. Login menggunakan akun tersebut.
4. Tambahkan kategori.
5. Tambahkan produk.
6. Uji pencarian, filter kategori, dan filter stok menipis.
7. Uji edit dan hapus produk.
8. Uji fitur **Tanya AI** jika `GEMINI_API_KEY` sudah aktif.

## Troubleshooting

### Frontend menampilkan `Failed to fetch`

Periksa:

- `VITE_API_URL` di project frontend mengarah ke `https://inventaris-be-two.vercel.app`.
- Backend memiliki deployment berstatus `Ready`.
- `FRONTEND_URL` backend sama dengan URL frontend production.
- Frontend di-deploy ulang setelah perubahan environment variable.

### Backend mengembalikan `401 Unauthorized`

Endpoint kategori dan produk membutuhkan JWT. Login terlebih dahulu dari frontend atau kirim header:

```http
Authorization: Bearer <access-token>
```

### Backend gagal terhubung ke database

Periksa `DATABASE_URL` pada environment **Production** project backend. Pastikan database Neon aktif dan URL menggunakan SSL.

### Perubahan GitHub tidak memicu deployment

Periksa:

- Repository yang terhubung adalah `Hebi-byte/inventaris-web`.
- Branch production adalah `main`.
- Root Directory sesuai project.
- GitHub App Vercel masih memiliki akses ke repository.

## Catatan keamanan

- Jangan commit `.env`.
- Jangan menaruh password database, JWT secret, atau Gemini API key di source code.
- Jangan menaruh secret di variable dengan prefix `VITE_`.
- Jika connection string database pernah tersebar, segera rotate password atau credential Neon.

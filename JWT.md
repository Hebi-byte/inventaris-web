# Laporan Praktikum Modul 11

## JWT Auth dan Keamanan Dasar — Inventaris Toko

**Project:** `inventaris-web`  
**Backend:** NestJS 12 + Prisma 6 + PostgreSQL  
**Frontend:** React + Vite  
**Tanggal pengujian:** 20 Desember 2026

---

## 1. Tujuan

Praktikum ini menambahkan autentikasi berbasis JWT pada aplikasi inventaris toko. Setelah login, client mengirim token melalui header:

```http
Authorization: Bearer <accessToken>
```

Endpoint inventaris menolak request tanpa token yang valid.

---

## 2. Struktur Auth yang Digunakan

### Backend

- `inventaris-be/src/auth/auth.controller.ts`
- `inventaris-be/src/auth/auth.service.ts`
- `inventaris-be/src/auth/auth.module.ts`
- `inventaris-be/src/auth/dto/register.dto.ts`
- `inventaris-be/src/auth/dto/login.dto.ts`
- `inventaris-be/src/auth/strategies/jwt.strategy.ts`
- `inventaris-be/src/auth/guards/jwt-auth.guard.ts`
- `inventaris-be/src/config/validate-env.ts`
- `inventaris-be/prisma/schema.prisma`

### Frontend

- `inventaris-fe/src/auth.ts`
- `inventaris-fe/src/AuthPage.tsx`
- `inventaris-fe/src/auth.css`
- `inventaris-fe/src/api.ts`
- `inventaris-fe/src/App.tsx`

---

## 3. Model User dan Password Hashing

Model `User` menyimpan hash password, bukan password asli:

```prisma
model User {
  id           String   @id @default(uuid())
  email        String   @unique
  passwordHash String
  createdAt    DateTime @default(now())
  updatedAt    DateTime @updatedAt

  @@map("users")
}
```

Password di-hash menggunakan bcrypt dengan `SALT_ROUNDS = 10`. Password asli tidak disimpan ke database dan tidak dikembalikan dalam response API.

Migrasi yang tersedia:

- `20261126051236_init`
- `20261204020929_add_user`

Status migrasi yang sudah dicek:

```text
Database schema is up to date!
```

---

## 4. Register dan Login

Endpoint autentikasi:

```http
POST /auth/register
POST /auth/login
```

Response berhasil berisi:

```json
{
  "accessToken": "<JWT>",
  "user": {
    "id": "<uuid>",
    "email": "user@example.com"
  }
}
```

Secret JWT dibaca dari `.env` melalui `ConfigModule`. Aplikasi menolak start jika `JWT_SECRET` kosong.

> Nilai `JWT_SECRET`, password database, dan access token tidak ditulis di dokumen ini.

---

## 5. Proteksi Endpoint dengan JWT Guard

Controller yang dilindungi:

- `CategoriesController`
- `ProductsController`

Route auth tetap publik karena register dan login dilakukan sebelum user memiliki token.

Route inventaris yang tersedia:

```text
GET     /categories
GET     /categories/:id
POST    /categories
PATCH   /categories/:id
DELETE  /categories/:id

GET     /products
GET     /products/:id
POST    /products
PATCH   /products/:id
DELETE  /products/:id
```

`JwtStrategy` mengambil token dari header `Authorization: Bearer ...`, memverifikasi signature dan expiry, lalu memastikan user masih ada di database.

---

## 6. Hasil Pengujian API

### 6.1 Register

Akun `budi@example.com` berhasil dibuat melalui `POST /auth/register`.

### 6.2 Login

Login berhasil dan server mengembalikan `accessToken`.

### 6.3 Request tanpa token

```http
GET /products
```

Hasil:

```text
401 Unauthorized
```

Ini adalah hasil yang diharapkan karena endpoint `/products` dilindungi JWT Guard.

### 6.4 Request dengan token valid

```http
GET /products
Authorization: Bearer <accessToken>
```

Hasil:

```text
200 OK
```

Data produk yang berhasil dibaca:

- Nama: `HP IPHONE`
- SKU: `12345`
- Kategori: `Elektronik`
- Harga: `Rp 7.000.000`
- Stok: `11`
- Minimum stok: `5`

### 6.5 Password salah

Login dengan password yang salah menghasilkan:

```text
401 Unauthorized
Email atau password salah
```

Pesan dibuat sama untuk email yang tidak ada dan password yang salah agar tidak membocorkan apakah suatu email telah terdaftar.

---

## 7. Hasil Pengujian Frontend

Frontend berjalan di:

```text
http://localhost:5173
```

Skenario yang berhasil diuji:

- Halaman login tampil saat belum memiliki sesi.
- Login sebagai `budi@example.com` berhasil.
- Register akun `ani@example.com` berhasil.
- Produk dan kategori berhasil dimuat dari backend.
- Request API membawa header `Authorization: Bearer ...`.
- Reload halaman tetap mempertahankan sesi.
- Logout menghapus sesi dan kembali ke halaman login.
- Password salah menampilkan `Email atau password salah`.
- Token yang diubah ditolak dan menampilkan `Sesi berakhir, silakan login lagi`.
- Setelah token invalid, `inventaris_token` dan `inventaris_email` dihapus dari Local Storage.

Frontend menyimpan sesi pada Local Storage dengan key:

```text
inventaris_token
inventaris_email
```

---

## 8. CORS

Frontend berhasil mengakses backend melalui origin:

```text
http://localhost:5173
```

Request preflight `OPTIONS` ke backend berhasil dengan status:

```text
204 No Content
```

Data inventaris tetap berhasil dimuat di browser.

---

## 9. Verifikasi Build dan Lint

### Backend

```powershell
npm run build
```

Hasil: **berhasil**.

```powershell
npm run lint
```

Hasil: masih ada satu peringatan/error `no-floating-promises` pada pemanggilan `bootstrap()` di `src/main.ts`.

Perbaikan yang disarankan:

```ts
void bootstrap();
```

### Frontend

```powershell
npm run build
npm run lint
```

Hasil: **berhasil**.

### Test backend

`npm test` masih memiliki 4 test lama yang gagal karena `PrismaService` belum disediakan sebagai mock pada test module:

```text
Nest can't resolve dependencies of the CategoriesService
Nest can't resolve dependencies of the ProductsService
```

Kegagalan ini berasal dari setup unit test, bukan dari pengujian alur JWT yang berhasil dilakukan secara manual.

---

## 10. Catatan Keamanan

- Password disimpan sebagai hash bcrypt.
- JWT secret tidak ditulis di source code.
- Endpoint categories dan products memerlukan JWT.
- Password tidak dicatat oleh logger.
- React melakukan escaping output secara default.
- Token di Local Storage dapat terbaca oleh JavaScript. Karena itu, pencegahan XSS tetap penting.
- Untuk aplikasi produksi, cookie `httpOnly` dan strategi CSRF dapat dipertimbangkan.

---

## 11. Dokumentasi Screenshot

Screenshot hasil pengujian disimpan di folder `img/jwt/`.

### 11.1 Register dan token

![Register berhasil dan access token](img/jwt/01-register-token.png)

Register berhasil dan backend mengembalikan response yang berisi `accessToken`.

### 11.2 Akses tanpa token — 401 Unauthorized

![Akses tanpa token ditolak](img/jwt/02-unauthorized-401.png)

Request ke `/products` tanpa header Authorization ditolak dengan status `401 Unauthorized`.

### 11.3 Akses dengan token valid

![Akses products dengan token valid](img/jwt/03-products-valid-token.png)

Request dengan Bearer token berhasil mengambil data produk dari backend.

### 11.4 Dashboard setelah login

![Dashboard inventaris setelah login](img/jwt/04-dashboard-login.png)

Frontend berhasil menampilkan kategori dan produk setelah login.

### 11.5 Token invalid dan sesi berakhir

![Sesi dihapus setelah token invalid](img/jwt/05-invalid-token-session.png)

Setelah token diubah, frontend menghapus sesi dan kembali ke halaman login dengan pesan `Sesi berakhir, silakan login lagi`.

### 11.6 CORS preflight

![CORS preflight berhasil](img/jwt/06-cors-preflight.png)

Request preflight `OPTIONS` ke backend terlihat dengan status `204 No Content`.

---

## 12. Kesimpulan

Autentikasi JWT pada project Inventaris Toko telah berjalan untuk alur utama:

1. User melakukan register.
2. Password di-hash dengan bcrypt.
3. User melakukan login.
4. Server menerbitkan JWT.
5. Frontend menyimpan token dan mengirimkannya pada request API.
6. Endpoint products dan categories menolak request tanpa token.
7. Token invalid menyebabkan sesi frontend dihapus.

Fitur yang sudah terbukti berjalan adalah register, login, proteksi endpoint, pemuatan data frontend, reload session, logout, dan penanganan token invalid.

Pekerjaan lanjutan yang belum tuntas adalah merapikan lint backend, memperbaiki mock `PrismaService` pada unit test, serta melakukan verifikasi rate limiting secara terpisah jika fitur tersebut memang diaktifkan pada konfigurasi final project.

# Integrasi AI Gemini

Dokumentasi fitur AI pada aplikasi inventaris.

## Arsitektur

```text
Frontend React
    |
    | POST /ai/ask
    v
Backend NestJS
    |
    | POST /v1beta/interactions
    | x-goog-api-key
    v
Google Gemini API
```

API key hanya disimpan di backend. Jangan menaruh API key di `inventaris-fe` atau di kode frontend.

## Konfigurasi

Buat atau edit file berikut:

```text
inventaris-be/.env
```

Isi konfigurasi:

```env
GEMINI_API_KEY=ISI_API_KEY_GEMINI_DI_SINI
GEMINI_BASE_URL="https://generativelanguage.googleapis.com/v1beta/interactions"
GEMINI_MODEL="gemini-3.8-flash"
```

Jangan commit file `.env` dan jangan membagikan API key.

Jika model sedang sibuk atau tidak tersedia, gunakan model Gemini lain yang tersedia untuk API key tersebut, misalnya:

```env
GEMINI_MODEL="gemini-3.7-flash"
```

Setelah mengubah `.env`, backend harus direstart.

## Menjalankan aplikasi

Terminal backend:

```bash
cd inventaris-be
npm run start:dev
```

Terminal frontend:

```bash
cd inventaris-fe
npm run dev
```

Buka website:

```text
http://localhost:5173
```

Login, lalu gunakan panel **Tanya AI** pada halaman inventaris.

Contoh prompt:

```text
Bagaimana cara mengelola stok produk agar tidak kehabisan?
```

## Endpoint backend

```http
POST http://localhost:3001/ai/ask
Authorization: Bearer <access-token>
Content-Type: application/json
```

Request:

```json
{
  "prompt": "Bagaimana cara mengelola stok produk?"
}
```

Response:

```json
{
  "answer": "..."
}
```

Endpoint membutuhkan JWT. Token dikirim otomatis oleh helper request di frontend.

## Implementasi

File utama:

```text
inventaris-be/src/ai/ai.module.ts
inventaris-be/src/ai/ai.controller.ts
inventaris-be/src/ai/ai.service.ts
inventaris-be/src/ai/dto/ask-ai.dto.ts
inventaris-fe/src/api.ts
inventaris-fe/src/App.tsx
```

`AiService` mengirim request ke Gemini Interactions API dengan format:

```json
{
  "model": "gemini-3.8-flash",
  "input": "pertanyaan user"
}
```

Header autentikasi:

```http
x-goog-api-key: <GEMINI_API_KEY>
```

Parser backend membaca teks dari `steps[].content[].text` pada respons Gemini.

## Error umum

### `GEMINI_API_KEY belum dikonfigurasi`

Penyebab yang mungkin:

- `GEMINI_API_KEY` belum ada di `inventaris-be/.env`.
- Backend belum direstart setelah `.env` diubah.
- Nama variabel salah. Gunakan persis `GEMINI_API_KEY`.

### `Gemini sedang sibuk (503)`

Provider Gemini sedang menolak request sementara karena kapasitas atau permintaan tinggi. Backend mencoba ulang maksimal tiga kali. Tunggu beberapa saat atau gunakan model lain.

### `Gemini error 403`

API key ditolak. Periksa API key, project Google AI Studio, billing atau akses modelnya.

### `Gemini error 404`

Periksa URL dan nama model. Untuk Interactions API, URL harus menyertakan `/interactions`:

```text
https://generativelanguage.googleapis.com/v1beta/interactions
```

Membuka URL tersebut langsung di browser bukan cara mengetes endpoint. Endpoint harus dipanggil menggunakan `POST` dengan header `x-goog-api-key`.

### `Gemini timeout setelah 30 detik`

Gemini tidak memberi respons dalam batas waktu backend. Coba ulangi atau gunakan model yang lebih cepat.

## Tes manual dengan curl

Setelah login, gunakan access token dari sesi browser:

```bash
curl -X POST http://localhost:3001/ai/ask \
  -H "Authorization: Bearer ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"prompt":"Balas singkat: OK"}'
```

Jangan menulis API key Gemini ke perintah frontend atau membagikan token akses.

## Batasan saat ini

Fitur AI saat ini menerima prompt bebas dan mengirimkannya ke Gemini. Daftar produk inventaris belum otomatis dimasukkan ke prompt AI.

Agar pertanyaan seperti `produk apa yang stoknya menipis?` dijawab berdasarkan database aktual, backend perlu mengambil data produk lalu menyertakannya dalam input Gemini.

## Referensi

- Google Gemini API Reference: https://ai.google.dev/api
- Gemini Interactions API: https://ai.google.dev/api/interactions-api-v1?lang=rest

# PAVO – Portal Aspirasi Desa

Portal untuk menyampaikan pengaduan, aspirasi warga, dan memantau tindak lanjut laporan desa.

## Teknologi

- Frontend: React + Vite
- Backend: Node.js + Express
- Database: PostgreSQL
- Storage gambar: Supabase Storage

## Menjalankan Project

### Backend

```bash
cd backend
npm install
npm run dev
```

Backend berjalan di `http://localhost:3000`.

### Frontend

Buka terminal baru:

```bash
cd frontend
npm install
npm run dev
```

Frontend berjalan di `http://localhost:5173`.

## Environment Backend

Buat file `backend/.env`:

```env
DATABASE_URL=postgresql://username:password@localhost:5432/nama_database
PORT=3000
AUTH_SECRET=isi_dengan_secret_random

NEXT_PUBLIC_SUPABASE_URL=https://project.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your_publishable_key
SUPABASE_SECRET_KEY=your_secret_key
SUPABASE_BUCKET=nama_bucket
```

Gunakan Secret API Key Supabase hanya di backend. Jangan memasukkan key tersebut ke frontend atau repository publik.

## Database

Jalankan struktur awal database menggunakan `backend/database/database.sql`, lalu jalankan migrasi yang diperlukan:

```bash
cd backend
npm run migrate:report-number
npm run migrate:category-icon
npm run migrate:report-evidence
npm run migrate:site-settings
```

## Fitur Utama

- Pengaduan masalah dan aspirasi warga
- Upload bukti foto
- Pemantauan status laporan
- Dashboard admin dan warga
- Manajemen pengguna, kategori, petugas, dan wilayah
- Pengaturan informasi website
- PAVO Assistant

## Struktur Folder

```text
backend/   API, database, migration, dan upload handler
frontend/  Tampilan React dan halaman aplikasi
```

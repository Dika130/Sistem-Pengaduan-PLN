# Sistem Informasi Pengaduan & Pengelolaan Gangguan Jaringan Internet
**PT PLN (Persero) UPT Bogor**

Implementasi sesuai PRD dengan arsitektur:
`Google Forms → Google Apps Script → Backend Node.js (Express) → Supabase (PostgreSQL + Realtime) → Frontend React (Vite + Chart.js)`

## Struktur Project
- `supabase/schema.sql` — Skema 7 tabel PostgreSQL + Index + Row Level Security (RLS) + publikasi Realtime.
- `supabase/seed.sql` — Data awal Gardu Induk wilayah UPT Bogor & contoh pengaduan.
- `backend/` — REST API & Webhook receiver (Node.js + Express + `@supabase/supabase-js` + `zod`).
- `frontend/` — Dashboard React + Vite + Chart.js (6 KPI cards, 2 grafik, tabel pengaduan aktif + checklist modal, detail & form penanganan, riwayat, manajemen GI, laporan rekap CSV/PDF, pengaturan SLA).
- `google-apps-script/Code.gs` — Script siap tempel ke Google Form untuk mengirim laporan ke backend.

## Cara Menjalankan (Langsung Jalan di Mode Demo)
Backend otomatis berjalan dalam **Mode Demo (in-memory)** apabila `SUPABASE_URL` belum diisi, sehingga dashboard langsung bisa dicoba termasuk tombol **Simulasi Google Form** di sidebar.

### 1. Jalankan Backend
```bash
cd backend
npm install
npm start
```
Backend berjalan di `http://localhost:5000`.

### 2. Jalankan Frontend
```bash
cd frontend
npm install
npm run dev
```
Frontend berjalan di `http://localhost:5173`.

## Menghubungkan ke Supabase Live
1. Buka **Supabase Dashboard → SQL Editor**, jalankan `supabase/schema.sql` lalu `supabase/seed.sql`.
2. Salin `backend/.env.example` menjadi `backend/.env` dan isi:
   - `SUPABASE_URL`
   - `SUPABASE_SERVICE_ROLE_KEY` (khusus backend saja, jangan ditaruh di frontend)
   - `WEBHOOK_SECRET`
3. Salin `frontend/.env.example` menjadi `frontend/.env` dan isi:
   - `VITE_API_URL=http://localhost:5000/api`
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_PUBLISHABLE_KEY` (untuk Supabase Realtime)
4. Restart backend & frontend. Indikator di pojok kanan atas akan berubah menjadi **Supabase Realtime**.

## Menghubungkan Google Form
1. Buka Google Form → klik **⋮ → Apps Script**, tempel isi `google-apps-script/Code.gs`.
2. Di **Project Settings → Script Properties**, isi `WEBHOOK_URL` (`https://<url-backend-publik>/api/webhook/gform`) dan `WEBHOOK_SECRET`.
3. Tambahkan Trigger: `onFormSubmit` → `From form` → `On form submit`.

# ⚡ Sistem Informasi Pengaduan & Pengelolaan Gangguan Jaringan — PT PLN (Persero) UPT Bogor

![React](https://img.shields.io/badge/React-18.3-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![Vite](https://img.shields.io/badge/Vite-5.4-646CFF?style=for-the-badge&logo=vite&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-Express_4-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL_%26_Edge_Functions-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white)
![Google Forms](https://img.shields.io/badge/Google_Forms-Apps_Script_Webhook-7248B9?style=for-the-badge&logo=googleforms&logoColor=white)
![Chart.js](https://img.shields.io/badge/Chart.js-4.4-FF6384?style=for-the-badge&logo=chartdotjs&logoColor=white)

> Sistem informasi berbasis web untuk menerima, memantau, menangani, dan merekapitulasi pengaduan gangguan jaringan internet antar-Gardu Induk (GI) pada **PT PLN (Persero) UPT Bogor** secara terpusat dan real-time.

---

## 🛠️ Tech Stack & Bahasa Pemrograman

| Lapisan | Teknologi & Bahasa | Keterangan |
|---|---|---|
| **Frontend** | **React 18**, **Vite 5**, **JavaScript (JSX)**, **CSS3**, **HTML5** | Antarmuka SPA responsif tema korporat PLN |
| **Visualisasi & Ikon** | **Chart.js** (`react-chartjs-2`), **Lucide React** | Grafik tren periode 6 bulan & distribusi per Gardu Induk |
| **Backend API** | **Node.js**, **Express.js**, **Zod**, **CORS**, **Dotenv** | RESTful API, validasi skema, RBAC (`Admin` & `Teknisi`), ekspor CSV |
| **Database & Cloud** | **Supabase (PostgreSQL 17)**, **Row Level Security (RLS)**, **Supabase Realtime** | 7 tabel relasional dengan keamanan tingkat baris |
| **Serverless Webhook** | **Supabase Edge Functions (TypeScript / Deno)** | Penerima webhook Google Forms 24 jam (`gform-webhook`) |
| **Input & Otomasi** | **Google Forms**, **Google Apps Script (JavaScript)** | Trigger otomatis `On form submit` ke webhook |
| **Keamanan Auth** | **Salted SHA-256 Hash**, **HMAC-SHA256 Token** | Penyimpanan password ter-hash & pemisahan hak akses peran |

---

## ✨ Fitur Utama

- **Integrasi Otomatis Google Form → Supabase:** Laporan baru dari Google Form langsung mendapat nomor tiket (`TIK-2026-XXXX`), dicek anti-duplikat, dihitung batas waktu SLA (WIB), dan memicu notifikasi.
- **Dashboard Analitik & KPI:** 6 kartu statistik (Total, Baru, Belum Selesai, Dalam Pemeriksaan, Selesai + persentase, dan Melewati SLA) serta 2 grafik interaktif.
- **Pemantauan SLA Real-Time:** Menandai otomatis tiket aktif yang melewati batas waktu penyelesaian dengan badge `Melewati SLA`.
- **Checklist Penyelesaian & Riwayat:** Teknisi dapat memperbarui status proses, mencatat hasil pemeriksaan/penanganan (opsional), dan mengonfirmasi checklist selesai.
- **Autentikasi & Modul Khusus Admin:** Login username & password (`Admin` & `Teknisi`), kelola pengguna (buat, edit username/password ter-hash, hapus), atur SLA, manajemen Gardu Induk (GI), laporan rekap (ekspor CSV/Excel & cetak PDF), serta paginasi 20 data dan pencarian di setiap halaman.

---

## 📁 Struktur Project

```text
├── backend/                 # RESTful API Node.js + Express.js
│   ├── src/config/          # Konfigurasi Supabase & Edge Bridge
│   ├── src/middleware/      # Verifikasi token, RBAC (Admin/Teknisi), & Webhook Secret
│   ├── src/routes/          # Auth, Users, Dashboard, Pengaduan, GI, Notifikasi, SLA, Laporan
│   └── src/utils/           # Generator nomor tiket, SLA, & HMAC token
├── frontend/                # Antarmuka Web React 18 + Vite
│   ├── public/              # Logo & favicon resmi PLN
│   └── src/                 # Komponen UI, Modal (<dialog>), Grafik, & Halaman
├── google-apps-script/      # Script Code.gs untuk trigger On form submit Google Form
└── supabase/                # schema.sql (7 tabel + RLS + Realtime) & seed.sql
```

---

## 🚀 Cara Menjalankan Lokal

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

### 3. Menghubungkan ke Supabase & Google Form
1. Jalankan `supabase/schema.sql` lalu `supabase/seed.sql` di **Supabase SQL Editor**.
2. Salin `backend/.env.example` menjadi `backend/.env` dan `frontend/.env.example` menjadi `frontend/.env`, lalu isi kredensial Supabase kamu (`SUPABASE_URL`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`).
3. Pasang `google-apps-script/Code.gs` di **Google Form → ⋮ → Apps Script**, isi `WEBHOOK_URL` dan `WEBHOOK_SECRET` di **Script Properties**, lalu aktifkan trigger **On form submit**.

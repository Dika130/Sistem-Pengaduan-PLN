-- ============================================================================
-- SEED DATA AWAL — PT PLN (PERSERO) UPT BOGOR
-- Jalankan setelah schema.sql pada Supabase SQL Editor
-- ============================================================================

-- 1. Data Awal Gardu Induk (GI) wilayah UPT Bogor
INSERT INTO public.gardu_induk (nama_gi, lokasi, keterangan) VALUES
  ('GI Cibinong', 'Cibinong, Kab. Bogor', 'Gardu Induk 150 kV Cibinong'),
  ('GI Sentul', 'Sentul, Babakan Madang, Kab. Bogor', 'Gardu Induk 150 kV Sentul'),
  ('GI Bogor Baru', 'Bogor Utara, Kota Bogor', 'Gardu Induk 150 kV Bogor Baru'),
  ('GI Kedung Badak', 'Tanah Sareal, Kota Bogor', 'Gardu Induk 150 kV Kedung Badak'),
  ('GI Gunung Putri', 'Gunung Putri, Kab. Bogor', 'Gardu Induk 150 kV Gunung Putri')
ON CONFLICT (nama_gi) DO NOTHING;

-- 2. Data Awal Admin & Teknisi
INSERT INTO public.users (nama, email, role) VALUES
  ('Admin UPT Bogor', 'admin.uptbogor@pln.co.id', 'admin'),
  ('Budi Santoso', 'budi.teknisi@pln.co.id', 'teknisi'),
  ('Andi Wijaya', 'andi.teknisi@pln.co.id', 'teknisi')
ON CONFLICT (email) DO NOTHING;

-- 3. Contoh Pengaduan Awal
WITH gi AS (SELECT id, nama_gi FROM public.gardu_induk)
INSERT INTO public.pengaduan (
  ticket_number, google_form_response_id, nama_pelapor, unit_pelapor,
  gardu_induk_id, jenis_gangguan, waktu_kejadian, deskripsi, kontak,
  status, sla_deadline, created_at, completed_at
)
VALUES
  (
    'TIK-2026-0148', 'gform-resp-0148', 'Rina Marlina', 'Operasi Sistem GI',
    (SELECT id FROM gi WHERE nama_gi = 'GI Cibinong'),
    'Koneksi Terputus', now() - interval '1 hour',
    'Link FO dari ruang kontrol ke server UPT terputus total sejak pukul 11.30 WIB.',
    '0812-8800-1122', 'Baru', now() + interval '23 hours', now() - interval '1 hour', NULL
  ),
  (
    'TIK-2026-0147', 'gform-resp-0147', 'Dedi Kurniawan', 'Pemeliharaan Jaringan',
    (SELECT id FROM gi WHERE nama_gi = 'GI Sentul'),
    'Intermiten', now() - interval '30 hours',
    'Koneksi internet sering putus-nyambung (packet loss > 35%) menghambat pelaporan harian.',
    '0813-9900-3344', 'Dalam Pemeriksaan', now() - interval '6 hours', now() - interval '30 hours', NULL
  ),
  (
    'TIK-2026-0146', 'gform-resp-0146', 'Hendra Pratama', 'Administrasi GI',
    (SELECT id FROM gi WHERE nama_gi = 'GI Bogor Baru'),
    'VPN Putus', now() - interval '8 hours',
    'Tunnel VPN menuju kantor UPT Bogor tidak dapat tersambung sejak pagi.',
    '0856-7711-2233', 'Dalam Penanganan', now() + interval '16 hours', now() - interval '8 hours', NULL
  ),
  (
    'TIK-2026-0145', 'gform-resp-0145', 'Siti Rahmawati', 'K3L & Umum',
    (SELECT id FROM gi WHERE nama_gi = 'GI Kedung Badak'),
    'Koneksi Terputus', now() - interval '3 hours',
    'Akses internet pada komputer monitoring ruang operator mati total.',
    '0812-4455-6677', 'Baru', now() + interval '21 hours', now() - interval '3 hours', NULL
  ),
  (
    'TIK-2026-0144', 'gform-resp-0144', 'Agus Setiawan', 'Operasi GI',
    (SELECT id FROM gi WHERE nama_gi = 'GI Gunung Putri'),
    'Lambat / Latency Tinggi', now() - interval '3 days',
    'Akses aplikasi internal lambat, ping rata-rata 450ms.',
    '0811-2233-4455', 'Selesai', now() - interval '2 days', now() - interval '3 days', now() - interval '2 days 4 hours'
  )
ON CONFLICT (ticket_number) DO NOTHING;

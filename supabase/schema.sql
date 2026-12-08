-- ============================================================================
-- SCHEMA DATABASE SUPABASE (PostgreSQL)
-- Sistem Informasi Pengaduan & Pengelolaan Gangguan Jaringan Internet
-- PT PLN (Persero) UPT Bogor
-- ============================================================================

-- 1. Tabel Users (Profil Admin & Teknisi, terhubung dengan auth.users jika pakai Supabase Auth)
CREATE TABLE IF NOT EXISTS public.users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  auth_user_id UUID UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  nama TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT,
  role TEXT NOT NULL CHECK (role IN ('admin', 'teknisi')) DEFAULT 'teknisi',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2. Tabel Gardu Induk (GI)
CREATE TABLE IF NOT EXISTS public.gardu_induk (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nama_gi TEXT NOT NULL UNIQUE,
  lokasi TEXT NOT NULL,
  keterangan TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 3. Tabel Pengaturan SLA (agar admin dapat menyesuaikan batas waktu sesuai kebijakan UPT Bogor)
CREATE TABLE IF NOT EXISTS public.sla_settings (
  id INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  default_sla_hours INTEGER NOT NULL DEFAULT 24 CHECK (default_sla_hours > 0),
  warning_before_hours INTEGER NOT NULL DEFAULT 4 CHECK (warning_before_hours >= 0),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

INSERT INTO public.sla_settings (id, default_sla_hours, warning_before_hours)
VALUES (1, 24, 4)
ON CONFLICT (id) DO NOTHING;

-- 4. Tabel Pengaduan
CREATE TABLE IF NOT EXISTS public.pengaduan (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_number TEXT NOT NULL UNIQUE,
  google_form_response_id TEXT UNIQUE,
  nama_pelapor TEXT NOT NULL,
  unit_pelapor TEXT NOT NULL,
  gardu_induk_id UUID REFERENCES public.gardu_induk(id) ON DELETE SET NULL,
  jenis_gangguan TEXT NOT NULL,
  waktu_kejadian TIMESTAMPTZ NOT NULL DEFAULT now(),
  deskripsi TEXT NOT NULL,
  kontak TEXT NOT NULL,
  lampiran_url TEXT,
  status TEXT NOT NULL DEFAULT 'Baru' CHECK (
    status IN (
      'Baru',
      'Menunggu Pemeriksaan',
      'Dalam Pemeriksaan',
      'Dalam Penanganan',
      'Selesai'
    )
  ),
  sla_deadline TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  completed_at TIMESTAMPTZ
);

-- 5. Tabel Penanganan (Catatan pemeriksaan, penyebab, tindakan, dan pengujian ulang teknisi)
CREATE TABLE IF NOT EXISTS public.penanganan (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  pengaduan_id UUID NOT NULL REFERENCES public.pengaduan(id) ON DELETE CASCADE,
  teknisi_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
  teknisi_nama TEXT,
  hasil_pemeriksaan TEXT,
  dugaan_penyebab TEXT,
  tindakan_penanganan TEXT NOT NULL,
  hasil_pengujian_ulang TEXT NOT NULL,
  keterangan_tambahan TEXT,
  waktu_penanganan TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 6. Tabel Riwayat Status (Audit trail perubahan status)
CREATE TABLE IF NOT EXISTS public.riwayat_status (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  pengaduan_id UUID NOT NULL REFERENCES public.pengaduan(id) ON DELETE CASCADE,
  user_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
  user_nama TEXT,
  status_sebelumnya TEXT,
  status_baru TEXT NOT NULL,
  keterangan TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 7. Tabel Notifikasi
CREATE TABLE IF NOT EXISTS public.notifikasi (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
  pengaduan_id UUID REFERENCES public.pengaduan(id) ON DELETE CASCADE,
  judul TEXT NOT NULL,
  pesan TEXT NOT NULL,
  jenis_notifikasi TEXT NOT NULL CHECK (
    jenis_notifikasi IN (
      'pengaduan_baru',
      'belum_ditangani',
      'belum_selesai',
      'melewati_sla',
      'penyelesaian'
    )
  ),
  is_read BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================================================
-- INDEXES UNTUK PERFORMA QUERY DASHBOARD & FILTER
-- ============================================================================
CREATE INDEX IF NOT EXISTS idx_pengaduan_status ON public.pengaduan(status);
CREATE INDEX IF NOT EXISTS idx_pengaduan_gi ON public.pengaduan(gardu_induk_id);
CREATE INDEX IF NOT EXISTS idx_pengaduan_created_at ON public.pengaduan(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_pengaduan_sla_deadline ON public.pengaduan(sla_deadline);
CREATE INDEX IF NOT EXISTS idx_penanganan_pengaduan ON public.penanganan(pengaduan_id);
CREATE INDEX IF NOT EXISTS idx_riwayat_pengaduan ON public.riwayat_status(pengaduan_id);
CREATE INDEX IF NOT EXISTS idx_notifikasi_unread ON public.notifikasi(is_read, created_at DESC);

-- ============================================================================
-- ROW LEVEL SECURITY (RLS) — WAJIB AKTIF UNTUK SEMUA TABEL DI SCHEMA PUBLIC
-- Catatan: Backend Node.js menggunakan service_role key (bypass RLS untuk webhook
-- & manajemen internal), sedangkan akses dari client frontend menggunakan role
-- authenticated dengan policy berbasis kepemilikan / app_metadata.role.
-- ============================================================================
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gardu_induk ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sla_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pengaduan ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.penanganan ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.riwayat_status ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifikasi ENABLE ROW LEVEL SECURITY;

-- Users: pengguna terautentikasi hanya bisa membaca profil sendiri, admin bisa baca semua
CREATE POLICY "users_select_own_or_admin" ON public.users
  FOR SELECT TO authenticated
  USING (
    auth_user_id = (SELECT auth.uid())
    OR ((SELECT auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin'
  );

-- Gardu Induk: semua staff (admin/teknisi) dapat membaca, hanya admin yang dapat mengubah
CREATE POLICY "gi_select_staff" ON public.gardu_induk
  FOR SELECT TO authenticated
  USING (
    ((SELECT auth.jwt()) -> 'app_metadata' ->> 'role') IN ('admin', 'teknisi')
  );

CREATE POLICY "gi_write_admin" ON public.gardu_induk
  FOR ALL TO authenticated
  USING (((SELECT auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin')
  WITH CHECK (((SELECT auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');

-- SLA Settings: staff baca, admin ubah
CREATE POLICY "sla_select_staff" ON public.sla_settings
  FOR SELECT TO authenticated
  USING (((SELECT auth.jwt()) -> 'app_metadata' ->> 'role') IN ('admin', 'teknisi'));

CREATE POLICY "sla_update_admin" ON public.sla_settings
  FOR UPDATE TO authenticated
  USING (((SELECT auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin')
  WITH CHECK (((SELECT auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');

-- Pengaduan: staff (admin/teknisi) dapat membaca & memperbarui
CREATE POLICY "pengaduan_select_staff" ON public.pengaduan
  FOR SELECT TO authenticated
  USING (((SELECT auth.jwt()) -> 'app_metadata' ->> 'role') IN ('admin', 'teknisi'));

CREATE POLICY "pengaduan_update_staff" ON public.pengaduan
  FOR UPDATE TO authenticated
  USING (((SELECT auth.jwt()) -> 'app_metadata' ->> 'role') IN ('admin', 'teknisi'))
  WITH CHECK (((SELECT auth.jwt()) -> 'app_metadata' ->> 'role') IN ('admin', 'teknisi'));

-- Penanganan & Riwayat Status: staff dapat membaca & menambah catatan
CREATE POLICY "penanganan_select_staff" ON public.penanganan
  FOR SELECT TO authenticated
  USING (((SELECT auth.jwt()) -> 'app_metadata' ->> 'role') IN ('admin', 'teknisi'));

CREATE POLICY "penanganan_insert_staff" ON public.penanganan
  FOR INSERT TO authenticated
  WITH CHECK (((SELECT auth.jwt()) -> 'app_metadata' ->> 'role') IN ('admin', 'teknisi'));

CREATE POLICY "riwayat_select_staff" ON public.riwayat_status
  FOR SELECT TO authenticated
  USING (((SELECT auth.jwt()) -> 'app_metadata' ->> 'role') IN ('admin', 'teknisi'));

CREATE POLICY "riwayat_insert_staff" ON public.riwayat_status
  FOR INSERT TO authenticated
  WITH CHECK (((SELECT auth.jwt()) -> 'app_metadata' ->> 'role') IN ('admin', 'teknisi'));

-- Notifikasi: pengguna melihat notifikasi miliknya atau notifikasi broadcast (user_id IS NULL)
CREATE POLICY "notifikasi_select_staff" ON public.notifikasi
  FOR SELECT TO authenticated
  USING (
    user_id IS NULL
    OR user_id IN (SELECT id FROM public.users WHERE auth_user_id = (SELECT auth.uid()))
  );

CREATE POLICY "notifikasi_update_staff" ON public.notifikasi
  FOR UPDATE TO authenticated
  USING (
    user_id IS NULL
    OR user_id IN (SELECT id FROM public.users WHERE auth_user_id = (SELECT auth.uid()))
  )
  WITH CHECK (
    user_id IS NULL
    OR user_id IN (SELECT id FROM public.users WHERE auth_user_id = (SELECT auth.uid()))
  );

-- ============================================================================
-- AKTIFKAN SUPABASE REALTIME UNTUK TABEL PENGADUAN & NOTIFIKASI
-- ============================================================================
ALTER PUBLICATION supabase_realtime ADD TABLE public.pengaduan;
ALTER PUBLICATION supabase_realtime ADD TABLE public.notifikasi;

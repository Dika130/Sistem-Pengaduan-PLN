const { newId } = require('../utils/ticket');

const now = Date.now();
const hour = 3600 * 1000;
const day = 24 * hour;

const garduInduk = [
  { id: 'gi-cibinong', nama_gi: 'GI Cibinong', lokasi: 'Cibinong, Kab. Bogor', keterangan: 'Gardu Induk 150 kV Cibinong', created_at: new Date(now - 90 * day).toISOString() },
  { id: 'gi-sentul', nama_gi: 'GI Sentul', lokasi: 'Sentul, Babakan Madang, Kab. Bogor', keterangan: 'Gardu Induk 150 kV Sentul', created_at: new Date(now - 90 * day).toISOString() },
  { id: 'gi-bogor-baru', nama_gi: 'GI Bogor Baru', lokasi: 'Bogor Utara, Kota Bogor', keterangan: 'Gardu Induk 150 kV Bogor Baru', created_at: new Date(now - 90 * day).toISOString() },
  { id: 'gi-kedung-badak', nama_gi: 'GI Kedung Badak', lokasi: 'Tanah Sareal, Kota Bogor', keterangan: 'Gardu Induk 150 kV Kedung Badak', created_at: new Date(now - 90 * day).toISOString() },
  { id: 'gi-gunung-putri', nama_gi: 'GI Gunung Putri', lokasi: 'Gunung Putri, Kab. Bogor', keterangan: 'Gardu Induk 150 kV Gunung Putri', created_at: new Date(now - 90 * day).toISOString() },
];

const users = [
  {
    id: 'u-admin',
    nama: 'Admin UPT Bogor',
    username: 'admin',
    email: 'admin.uptbogor@pln.co.id',
    password_hash: 'pln_admin_salt:a8dd2b347e90bdc5b2819d757f8dc473bd51bf864da0599ae12f1868b5ce59cd',
    role: 'admin',
    created_at: new Date(now - 90 * day).toISOString(),
  },
  {
    id: 'u-teknisi',
    nama: 'Budi Santoso',
    username: 'teknisi',
    email: 'budi.teknisi@pln.co.id',
    password_hash: 'pln_teknisi_salt:c74b5cb1e512d6bfd97b925918d81717df3f4b1e1e34e449d01dee5a63aacd9b',
    role: 'teknisi',
    created_at: new Date(now - 90 * day).toISOString(),
  },
];

const slaSettings = {
  id: 1,
  default_sla_hours: 24,
  warning_before_hours: 4,
  updated_at: new Date(now - 2 * day).toISOString(),
};

let ticketCounter = 148;

const pengaduan = [
  {
    id: 'p-148',
    ticket_number: 'TIK-2026-0148',
    google_form_response_id: 'gform-resp-0148',
    nama_pelapor: 'Rina Marlina',
    unit_pelapor: 'Operasi Sistem GI',
    gardu_induk_id: 'gi-cibinong',
    jenis_gangguan: 'Koneksi Terputus',
    waktu_kejadian: new Date(now - 1 * hour).toISOString(),
    deskripsi: 'Link fiber optik dari ruang kontrol GI Cibinong menuju server UPT Bogor terputus total sejak pukul 11.30 WIB.',
    kontak: '0812-8800-1122',
    lampiran_url: '',
    status: 'Baru',
    sla_deadline: new Date(now + 23 * hour).toISOString(),
    created_at: new Date(now - 1 * hour).toISOString(),
    completed_at: null,
  },
  {
    id: 'p-147',
    ticket_number: 'TIK-2026-0147',
    google_form_response_id: 'gform-resp-0147',
    nama_pelapor: 'Dedi Kurniawan',
    unit_pelapor: 'Pemeliharaan Jaringan',
    gardu_induk_id: 'gi-sentul',
    jenis_gangguan: 'Intermiten',
    waktu_kejadian: new Date(now - 30 * hour).toISOString(),
    deskripsi: 'Koneksi internet sering putus-nyambung (packet loss > 35%) menghambat pengiriman laporan harian SCADA & administrasi.',
    kontak: '0813-9900-3344',
    lampiran_url: '',
    status: 'Dalam Pemeriksaan',
    sla_deadline: new Date(now - 6 * hour).toISOString(),
    created_at: new Date(now - 30 * hour).toISOString(),
    completed_at: null,
  },
  {
    id: 'p-146',
    ticket_number: 'TIK-2026-0146',
    google_form_response_id: 'gform-resp-0146',
    nama_pelapor: 'Hendra Pratama',
    unit_pelapor: 'Administrasi GI',
    gardu_induk_id: 'gi-bogor-baru',
    jenis_gangguan: 'VPN Putus',
    waktu_kejadian: new Date(now - 8 * hour).toISOString(),
    deskripsi: 'Tunnel VPN menuju kantor UPT Bogor tidak dapat tersambung sejak pagi, aplikasi internal tidak bisa diakses.',
    kontak: '0856-7711-2233',
    lampiran_url: '',
    status: 'Dalam Penanganan',
    sla_deadline: new Date(now + 16 * hour).toISOString(),
    created_at: new Date(now - 8 * hour).toISOString(),
    completed_at: null,
  },
  {
    id: 'p-145',
    ticket_number: 'TIK-2026-0145',
    google_form_response_id: 'gform-resp-0145',
    nama_pelapor: 'Siti Rahmawati',
    unit_pelapor: 'K3L & Umum',
    gardu_induk_id: 'gi-kedung-badak',
    jenis_gangguan: 'Koneksi Terputus',
    waktu_kejadian: new Date(now - 3 * hour).toISOString(),
    deskripsi: 'Akses internet pada komputer monitoring ruang operator mati total setelah hujan deras.',
    kontak: '0812-4455-6677',
    lampiran_url: '',
    status: 'Baru',
    sla_deadline: new Date(now + 21 * hour).toISOString(),
    created_at: new Date(now - 3 * hour).toISOString(),
    completed_at: null,
  },
  {
    id: 'p-144',
    ticket_number: 'TIK-2026-0144',
    google_form_response_id: 'gform-resp-0144',
    nama_pelapor: 'Fajar Nugroho',
    unit_pelapor: 'Operasi GI',
    gardu_induk_id: 'gi-sentul',
    jenis_gangguan: 'Lambat / Latency Tinggi',
    waktu_kejadian: new Date(now - 36 * hour).toISOString(),
    deskripsi: 'Ping menuju gateway UPT tinggi di atas 400ms, sinkronisasi data tertunda.',
    kontak: '0815-6677-8899',
    lampiran_url: '',
    status: 'Menunggu Pemeriksaan',
    sla_deadline: new Date(now - 12 * hour).toISOString(),
    created_at: new Date(now - 36 * hour).toISOString(),
    completed_at: null,
  },
  {
    id: 'p-143',
    ticket_number: 'TIK-2026-0143',
    google_form_response_id: 'gform-resp-0143',
    nama_pelapor: 'Agus Setiawan',
    unit_pelapor: 'Operasi GI',
    gardu_induk_id: 'gi-gunung-putri',
    jenis_gangguan: 'Lambat / Latency Tinggi',
    waktu_kejadian: new Date(now - 4 * day).toISOString(),
    deskripsi: 'Akses aplikasi internal lambat pada shift pagi.',
    kontak: '0811-2233-4455',
    lampiran_url: '',
    status: 'Selesai',
    sla_deadline: new Date(now - 3 * day).toISOString(),
    created_at: new Date(now - 4 * day).toISOString(),
    completed_at: new Date(now - 3.5 * day).toISOString(),
  },
  {
    id: 'p-142',
    ticket_number: 'TIK-2026-0142',
    google_form_response_id: 'gform-resp-0142',
    nama_pelapor: 'Wahyu Hidayat',
    unit_pelapor: 'Proteksi & Meter',
    gardu_induk_id: 'gi-cibinong',
    jenis_gangguan: 'Koneksi Terputus',
    waktu_kejadian: new Date(now - 10 * day).toISOString(),
    deskripsi: 'Switch ruang relay tidak mendapat IP DHCP dari router utama.',
    kontak: '0812-1010-2020',
    lampiran_url: '',
    status: 'Selesai',
    sla_deadline: new Date(now - 9 * day).toISOString(),
    created_at: new Date(now - 10 * day).toISOString(),
    completed_at: new Date(now - 9.4 * day).toISOString(),
  },
  {
    id: 'p-141',
    ticket_number: 'TIK-2026-0141',
    google_form_response_id: 'gform-resp-0141',
    nama_pelapor: 'Nadia Putri',
    unit_pelapor: 'Administrasi GI',
    gardu_induk_id: 'gi-bogor-baru',
    jenis_gangguan: 'Intermiten',
    waktu_kejadian: new Date(now - 18 * day).toISOString(),
    deskripsi: 'Wi-Fi ruang rapat dan LAN lantai 2 sering disconnect setiap 15 menit.',
    kontak: '0813-5566-7788',
    lampiran_url: '',
    status: 'Selesai',
    sla_deadline: new Date(now - 17 * day).toISOString(),
    created_at: new Date(now - 18 * day).toISOString(),
    completed_at: new Date(now - 17.5 * day).toISOString(),
  },
];

const penanganan = [
  {
    id: 'pen-1',
    pengaduan_id: 'p-143',
    teknisi_nama: 'Budi Santoso',
    hasil_pemeriksaan: 'Terdeteksi utilisasi bandwidth penuh akibat sinkronisasi backup terjadwal pada jam kerja.',
    dugaan_penyebab: 'Konfigurasi jadwal backup & kabel patch cord port 4 terdegradasi.',
    tindakan_penanganan: 'Mengganti patch cord Cat6 dan berkoordinasi memindahkan jadwal backup ke pukul 23.00 WIB.',
    hasil_pengujian_ulang: 'Ping stabil di 14ms, packet loss 0%, akses aplikasi normal.',
    keterangan_tambahan: 'Sudah dikonfirmasi dengan operator GI Gunung Putri.',
    waktu_penanganan: new Date(now - 3.5 * day).toISOString(),
    created_at: new Date(now - 3.5 * day).toISOString(),
  },
  {
    id: 'pen-2',
    pengaduan_id: 'p-146',
    teknisi_nama: 'Andi Wijaya',
    hasil_pemeriksaan: 'Sesi IPSec tunnel berhenti pada router cabang GI Bogor Baru.',
    dugaan_penyebab: 'Perubahan IP gateway ISP sekunder.',
    tindakan_penanganan: 'Sedang melakukan koordinasi verifikasi parameter tunnel dengan tim jaringan UPT.',
    hasil_pengujian_ulang: 'Menunggu hasil uji ping tunnel.',
    keterangan_tambahan: '',
    waktu_penanganan: new Date(now - 3 * hour).toISOString(),
    created_at: new Date(now - 3 * hour).toISOString(),
  },
];

const riwayatStatus = [
  {
    id: 'r-1',
    pengaduan_id: 'p-147',
    user_nama: 'Sistem (Google Form)',
    status_sebelumnya: null,
    status_baru: 'Baru',
    keterangan: 'Pengaduan diterima dari Google Form.',
    created_at: new Date(now - 30 * hour).toISOString(),
  },
  {
    id: 'r-2',
    pengaduan_id: 'p-147',
    user_nama: 'Budi Santoso',
    status_sebelumnya: 'Baru',
    status_baru: 'Dalam Pemeriksaan',
    keterangan: 'Mulai pengecekan redaman link dan ping ke gateway GI Sentul.',
    created_at: new Date(now - 20 * hour).toISOString(),
  },
  {
    id: 'r-3',
    pengaduan_id: 'p-143',
    user_nama: 'Budi Santoso',
    status_sebelumnya: 'Dalam Penanganan',
    status_baru: 'Selesai',
    keterangan: 'Checklist selesai dikonfirmasi setelah pengujian ulang berhasil.',
    created_at: new Date(now - 3.5 * day).toISOString(),
  },
];

const notifikasi = [
  {
    id: 'n-1',
    pengaduan_id: 'p-147',
    judul: 'Peringatan Melewati SLA',
    pesan: 'TIK-2026-0147 melewati batas SLA - GI Sentul',
    jenis_notifikasi: 'melewati_sla',
    is_read: false,
    created_at: new Date(now - 2 * hour).toISOString(),
  },
  {
    id: 'n-2',
    pengaduan_id: 'p-148',
    judul: 'Pengaduan Baru Masuk',
    pesan: 'Pengaduan baru via Google Form - GI Cibinong (TIK-2026-0148)',
    jenis_notifikasi: 'pengaduan_baru',
    is_read: false,
    created_at: new Date(now - 1 * hour).toISOString(),
  },
  {
    id: 'n-3',
    pengaduan_id: 'p-144',
    judul: 'Menunggu Pemeriksaan',
    pesan: 'TIK-2026-0144 menunggu pemeriksaan & melewati SLA - GI Sentul',
    jenis_notifikasi: 'belum_ditangani',
    is_read: false,
    created_at: new Date(now - 4 * hour).toISOString(),
  },
];

function nextTicketSequence() {
  ticketCounter += 1;
  return ticketCounter;
}

function getGiName(giId) {
  const found = garduInduk.find((g) => g.id === giId);
  return found ? found.nama_gi : 'Tidak Diketahui';
}

function enrichPengaduan(item) {
  return {
    ...item,
    gardu_induk: garduInduk.find((g) => g.id === item.gardu_induk_id) || null,
    nama_gi: getGiName(item.gardu_induk_id),
  };
}

function pushNotifikasi({ pengaduan_id, judul, pesan, jenis_notifikasi }) {
  const notif = {
    id: newId(),
    pengaduan_id: pengaduan_id || null,
    judul,
    pesan,
    jenis_notifikasi,
    is_read: false,
    created_at: new Date().toISOString(),
  };
  notifikasi.unshift(notif);
  return notif;
}

module.exports = {
  users,
  garduInduk,
  slaSettings,
  pengaduan,
  penanganan,
  riwayatStatus,
  notifikasi,
  nextTicketSequence,
  enrichPengaduan,
  pushNotifikasi,
};

const express = require('express');
const { supabase, isSupabaseConfigured } = require('../config/supabase');
const { isEdgeBridgeConfigured, callEdgeBridge } = require('../config/edgeBridge');
const demoStore = require('../data/demoStore');
const { isSlaOverdue } = require('../utils/ticket');

const router = express.Router();

function escapeCsv(val) {
  const str = val == null ? '' : String(val);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

async function fetchFilteredReport(query) {
  const { startDate, endDate, giId, status, jenisGangguan } = query;
  let rows = [];

  if (isSupabaseConfigured) {
    let q = supabase
      .from('pengaduan')
      .select('*, gardu_induk(nama_gi), penanganan(teknisi_nama, tindakan_penanganan, hasil_pengujian_ulang)')
      .order('created_at', { ascending: false });

    if (giId && giId !== 'Semua') q = q.eq('gardu_induk_id', giId);
    if (status && status !== 'Semua') q = q.eq('status', status);
    if (startDate) q = q.gte('created_at', new Date(startDate).toISOString());
    if (endDate) {
      const end = new Date(endDate);
      end.setHours(23, 59, 59, 999);
      q = q.lte('created_at', end.toISOString());
    }

    const { data, error } = await q;
    if (error) throw error;
    rows = (data || []).map((item) => {
      const latestPen = item.penanganan?.[0];
      return {
        ...item,
        nama_gi: item.gardu_induk?.nama_gi || 'Tidak Diketahui',
        teknisi_nama: latestPen?.teknisi_nama || '-',
        tindakan_penanganan: latestPen?.tindakan_penanganan || '-',
        is_overdue: isSlaOverdue(item),
      };
    });
  } else if (isEdgeBridgeConfigured) {
    const state = await callEdgeBridge('get_all_state');
    rows = (state.pengaduan || []).map((item) => {
      const latestPen = (state.penanganan || []).find((p) => p.pengaduan_id === item.id);
      return {
        ...item,
        nama_gi: item.gardu_induk?.nama_gi || 'Tidak Diketahui',
        teknisi_nama: latestPen?.teknisi_nama || '-',
        tindakan_penanganan: latestPen?.tindakan_penanganan || '-',
        is_overdue: isSlaOverdue(item),
      };
    });
    if (giId && giId !== 'Semua') rows = rows.filter((r) => r.gardu_induk_id === giId);
    if (status && status !== 'Semua') rows = rows.filter((r) => r.status === status);
    if (startDate) {
      const startMs = new Date(startDate).getTime();
      rows = rows.filter((r) => new Date(r.created_at).getTime() >= startMs);
    }
    if (endDate) {
      const end = new Date(endDate);
      end.setHours(23, 59, 59, 999);
      rows = rows.filter((r) => new Date(r.created_at).getTime() <= end.getTime());
    }
  } else {
    rows = demoStore.pengaduan.map((item) => {
      const enriched = demoStore.enrichPengaduan(item);
      const latestPen = demoStore.penanganan.find((p) => p.pengaduan_id === item.id);
      return {
        ...enriched,
        teknisi_nama: latestPen?.teknisi_nama || '-',
        tindakan_penanganan: latestPen?.tindakan_penanganan || '-',
        is_overdue: isSlaOverdue(item),
      };
    });

    if (giId && giId !== 'Semua') rows = rows.filter((r) => r.gardu_induk_id === giId);
    if (status && status !== 'Semua') rows = rows.filter((r) => r.status === status);
    if (startDate) {
      const startMs = new Date(startDate).getTime();
      rows = rows.filter((r) => new Date(r.created_at).getTime() >= startMs);
    }
    if (endDate) {
      const end = new Date(endDate);
      end.setHours(23, 59, 59, 999);
      rows = rows.filter((r) => new Date(r.created_at).getTime() <= end.getTime());
    }
  }

  if (jenisGangguan && jenisGangguan !== 'Semua') {
    rows = rows.filter((r) => r.jenis_gangguan.toLowerCase().includes(String(jenisGangguan).toLowerCase()));
  }
  return rows;
}

router.get('/', async (req, res) => {
  try {
    const rows = await fetchFilteredReport(req.query);
    return res.json({ data: rows });
  } catch (err) {
    console.error('[GET /api/laporan]', err);
    return res.status(500).json({ error: 'Gagal memuat laporan rekapitulasi.' });
  }
});

router.get('/export/csv', async (req, res) => {
  try {
    const rows = await fetchFilteredReport(req.query);
    const headers = [
      'No. Tiket',
      'Tanggal Laporan',
      'Nama Pelapor',
      'Unit',
      'Gardu Induk (GI)',
      'Jenis Gangguan',
      'Status',
      'Melewati SLA',
      'Teknisi',
      'Tindakan Penanganan',
      'Waktu Selesai',
    ];
    const lines = [
      headers.join(','),
      ...rows.map((r) =>
        [
          r.ticket_number,
          r.created_at,
          r.nama_pelapor,
          r.unit_pelapor,
          r.nama_gi,
          r.jenis_gangguan,
          r.status,
          r.is_overdue ? 'Ya' : 'Tidak',
          r.teknisi_nama,
          r.tindakan_penanganan,
          r.completed_at || '-',
        ]
          .map(escapeCsv)
          .join(',')
      ),
    ];

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="rekap-pengaduan-pln-upt-bogor.csv"');
    return res.send('\uFEFF' + lines.join('\r\n'));
  } catch (err) {
    console.error('[GET /api/laporan/export/csv]', err);
    return res.status(500).json({ error: 'Gagal mengekspor laporan CSV.' });
  }
});

module.exports = router;

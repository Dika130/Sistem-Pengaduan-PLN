const express = require('express');
const { z } = require('zod');
const { supabase, isSupabaseConfigured } = require('../config/supabase');
const { isEdgeBridgeConfigured, callEdgeBridge } = require('../config/edgeBridge');
const demoStore = require('../data/demoStore');
const { isSlaOverdue, getSlaRemainingMs, newId } = require('../utils/ticket');
const { requireAuth, requireAdmin } = require('../middleware/auth');

const router = express.Router();

const VALID_STATUSES = [
  'Baru',
  'Menunggu Pemeriksaan',
  'Dalam Pemeriksaan',
  'Dalam Penanganan',
  'Selesai',
  'Ditolak',
];

const updateStatusSchema = z.object({
  status: z.enum(VALID_STATUSES),
  keterangan: z.string().optional().default(''),
});

const penangananSchema = z.object({
  teknisi_nama: z.string().min(2, 'Nama teknisi wajib diisi'),
  status: z.enum(VALID_STATUSES).optional(),
  hasil_pemeriksaan: z.string().optional().default(''),
  dugaan_penyebab: z.string().optional().default(''),
  tindakan_penanganan: z.string().optional().default(''),
  hasil_pengujian_ulang: z.string().optional().default(''),
  keterangan_tambahan: z.string().optional().default(''),
  mark_complete: z.boolean().optional().default(false),
});

// GET /api/pengaduan?activeOnly=true&status=...&giId=...&search=...
router.get('/', async (req, res) => {
  try {
    const { activeOnly, status, giId, search } = req.query;

    let rows = [];
    if (isSupabaseConfigured) {
      let query = supabase
        .from('pengaduan')
        .select('*, gardu_induk(id, nama_gi, lokasi)')
        .order('created_at', { ascending: false });

      if (activeOnly === 'true') query = query.not('status', 'in', '("Selesai","Ditolak")');
      if (status && status !== 'Semua') query = query.eq('status', status);
      if (giId && giId !== 'Semua') query = query.eq('gardu_induk_id', giId);

      const { data, error } = await query;
      if (error) throw error;
      rows = (data || []).map((item) => ({
        ...item,
        nama_gi: item.gardu_induk?.nama_gi || 'Tidak Diketahui',
        is_overdue: isSlaOverdue(item),
        sla_remaining_ms: getSlaRemainingMs(item),
      }));
    } else if (isEdgeBridgeConfigured) {
      const state = await callEdgeBridge('get_all_state');
      const latestTeknisiByPengaduan = new Map();
      for (const pen of state.penanganan || []) {
        if (!latestTeknisiByPengaduan.has(pen.pengaduan_id) && pen.teknisi_nama) {
          latestTeknisiByPengaduan.set(pen.pengaduan_id, pen.teknisi_nama);
        }
      }
      rows = (state.pengaduan || []).map((item) => ({
        ...item,
        teknisi_penanggung_jawab:
          item.teknisi_penanggung_jawab || latestTeknisiByPengaduan.get(item.id) || null,
        nama_gi: item.gardu_induk?.nama_gi || 'Tidak Diketahui',
        is_overdue: isSlaOverdue(item),
        sla_remaining_ms: getSlaRemainingMs(item),
      }));
      if (activeOnly === 'true') {
        rows = rows.filter((r) => r.status !== 'Selesai' && r.status !== 'Ditolak');
      }
      if (status && status !== 'Semua') {
        rows = status === 'Melewati SLA' ? rows.filter((r) => r.is_overdue) : rows.filter((r) => r.status === status);
      }
      if (giId && giId !== 'Semua') rows = rows.filter((r) => r.gardu_induk_id === giId);
    } else {
      rows = demoStore.pengaduan.map((item) => ({
        ...demoStore.enrichPengaduan(item),
        is_overdue: isSlaOverdue(item),
        sla_remaining_ms: getSlaRemainingMs(item),
      }));
      if (activeOnly === 'true') {
        rows = rows.filter((r) => r.status !== 'Selesai' && r.status !== 'Ditolak');
      }
      if (status && status !== 'Semua') {
        if (status === 'Melewati SLA') {
          rows = rows.filter((r) => r.is_overdue);
        } else {
          rows = rows.filter((r) => r.status === status);
        }
      }
      if (giId && giId !== 'Semua') rows = rows.filter((r) => r.gardu_induk_id === giId);
    }

    if (search && String(search).trim()) {
      const q = String(search).toLowerCase().trim();
      rows = rows.filter(
        (r) =>
          r.ticket_number.toLowerCase().includes(q) ||
          r.nama_pelapor.toLowerCase().includes(q) ||
          r.nama_gi.toLowerCase().includes(q) ||
          r.jenis_gangguan.toLowerCase().includes(q) ||
          r.deskripsi.toLowerCase().includes(q)
      );
    }

    return res.json({ data: rows });
  } catch (err) {
    console.error('[GET /api/pengaduan]', err);
    return res.status(500).json({ error: 'Gagal memuat daftar pengaduan.' });
  }
});

// GET /api/pengaduan/:id (termasuk catatan penanganan & riwayat status)
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    if (isSupabaseConfigured) {
      const [
        { data: item, error: e1 },
        { data: penList, error: e2 },
        { data: riwList, error: e3 },
      ] = await Promise.all([
        supabase
          .from('pengaduan')
          .select('*, gardu_induk(id, nama_gi, lokasi)')
          .eq('id', id)
          .single(),
        supabase
          .from('penanganan')
          .select('*')
          .eq('pengaduan_id', id)
          .order('created_at', { ascending: false }),
        supabase
          .from('riwayat_status')
          .select('*')
          .eq('pengaduan_id', id)
          .order('created_at', { ascending: false }),
      ]);
      if (e1 || !item) return res.status(404).json({ error: 'Pengaduan tidak ditemukan.' });
      if (e2) throw e2;
      if (e3) throw e3;

      return res.json({
        data: {
          ...item,
          nama_gi: item.gardu_induk?.nama_gi || 'Tidak Diketahui',
          is_overdue: isSlaOverdue(item),
          penanganan: penList || [],
          riwayat_status: riwList || [],
        },
      });
    }

    if (isEdgeBridgeConfigured) {
      const state = await callEdgeBridge('get_all_state');
      const item = (state.pengaduan || []).find((p) => p.id === id);
      if (!item) return res.status(404).json({ error: 'Pengaduan tidak ditemukan.' });
      return res.json({
        data: {
          ...item,
          nama_gi: item.gardu_induk?.nama_gi || 'Tidak Diketahui',
          is_overdue: isSlaOverdue(item),
          sla_remaining_ms: getSlaRemainingMs(item),
          penanganan: (state.penanganan || []).filter((p) => p.pengaduan_id === id),
          riwayat_status: (state.riwayat_status || []).filter((r) => r.pengaduan_id === id),
        },
      });
    }

    const found = demoStore.pengaduan.find((p) => p.id === id);
    if (!found) return res.status(404).json({ error: 'Pengaduan tidak ditemukan.' });

    return res.json({
      data: {
        ...demoStore.enrichPengaduan(found),
        is_overdue: isSlaOverdue(found),
        penanganan: demoStore.penanganan.filter((p) => p.pengaduan_id === id),
        riwayat_status: demoStore.riwayatStatus.filter((r) => r.pengaduan_id === id),
      },
    });
  } catch (err) {
    console.error('[GET /api/pengaduan/:id]', err);
    return res.status(500).json({ error: 'Gagal memuat detail pengaduan.' });
  }
});

// PATCH /api/pengaduan/:id/status
router.patch('/:id/status', async (req, res) => {
  try {
    const parsed = updateStatusSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Status tidak valid.', details: parsed.error.flatten() });
    }

    const { id } = req.params;
    const { status, keterangan } = parsed.data;
    const actorName = req.actor?.nama || 'Teknisi UPT';

    if (isSupabaseConfigured) {
      const { data: current, error: fetchErr } = await supabase
        .from('pengaduan')
        .select('*')
        .eq('id', id)
        .single();
      if (fetchErr || !current) return res.status(404).json({ error: 'Pengaduan tidak ditemukan.' });

      const updates = {
        status,
        completed_at: status === 'Selesai' ? new Date().toISOString() : null,
      };
      const { data: updated, error: updErr } = await supabase
        .from('pengaduan')
        .update(updates)
        .eq('id', id)
        .select('*, gardu_induk(id, nama_gi, lokasi)')
        .single();
      if (updErr) throw updErr;

      await supabase.from('riwayat_status').insert({
        pengaduan_id: id,
        user_nama: actorName,
        status_sebelumnya: current.status,
        status_baru: status,
        keterangan: keterangan || `Status diubah menjadi ${status}.`,
      });

      return res.json({
        message: `Status pengaduan diperbarui menjadi ${status}.`,
        data: { ...updated, nama_gi: updated.gardu_induk?.nama_gi || 'Tidak Diketahui' },
      });
    }

    if (isEdgeBridgeConfigured) {
      const result = await callEdgeBridge('update_status', {
        id,
        status,
        keterangan,
        actor_nama: actorName,
      });
      return res.json({
        message: `Status pengaduan diperbarui menjadi ${status}.`,
        data: result.data,
      });
    }

    const found = demoStore.pengaduan.find((p) => p.id === id);
    if (!found) return res.status(404).json({ error: 'Pengaduan tidak ditemukan.' });

    const prevStatus = found.status;
    found.status = status;
    found.completed_at = status === 'Selesai' ? new Date().toISOString() : null;

    demoStore.riwayatStatus.unshift({
      id: newId(),
      pengaduan_id: id,
      user_nama: actorName,
      status_sebelumnya: prevStatus,
      status_baru: status,
      keterangan: keterangan || `Status diubah menjadi ${status}.`,
      created_at: new Date().toISOString(),
    });

    return res.json({
      message: `Status pengaduan diperbarui menjadi ${status}.`,
      data: demoStore.enrichPengaduan(found),
    });
  } catch (err) {
    console.error('[PATCH /api/pengaduan/:id/status]', err);
    return res.status(500).json({ error: 'Gagal memperbarui status pengaduan.' });
  }
});

// POST /api/pengaduan/:id/penanganan (juga dipakai untuk konfirmasi checklist selesai)
router.post('/:id/penanganan', async (req, res) => {
  try {
    const parsed = penangananSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: 'Tindakan penanganan dan hasil pengujian ulang wajib diisi.',
        details: parsed.error.flatten().fieldErrors,
      });
    }

    const { id } = req.params;
    const data = parsed.data;
    const nowIso = new Date().toISOString();

    if (isSupabaseConfigured) {
      const { data: current, error: fetchErr } = await supabase
        .from('pengaduan')
        .select('*, gardu_induk(nama_gi)')
        .eq('id', id)
        .single();
      if (fetchErr || !current) return res.status(404).json({ error: 'Pengaduan tidak ditemukan.' });

      const { data: penRow, error: penErr } = await supabase
        .from('penanganan')
        .insert({
          pengaduan_id: id,
          teknisi_nama: data.teknisi_nama,
          hasil_pemeriksaan: data.hasil_pemeriksaan,
          dugaan_penyebab: data.dugaan_penyebab,
          tindakan_penanganan: data.tindakan_penanganan,
          hasil_pengujian_ulang: data.hasil_pengujian_ulang,
          keterangan_tambahan: data.keterangan_tambahan,
          waktu_penanganan: nowIso,
        })
        .select('*')
        .single();
      if (penErr) throw penErr;

      const nextStatus = data.mark_complete ? 'Selesai' : 'Dalam Penanganan';
      await supabase
        .from('pengaduan')
        .update({
          status: nextStatus,
          completed_at: data.mark_complete ? nowIso : current.completed_at,
        })
        .eq('id', id);

      await supabase.from('riwayat_status').insert({
        pengaduan_id: id,
        user_nama: data.teknisi_nama,
        status_sebelumnya: current.status,
        status_baru: nextStatus,
        keterangan: data.mark_complete
          ? 'Checklist penyelesaian dikonfirmasi setelah pengujian ulang.'
          : 'Catatan pemeriksaan dan tindakan penanganan disimpan.',
      });

      if (data.mark_complete) {
        await supabase.from('notifikasi').insert({
          pengaduan_id: id,
          judul: 'Pengaduan Selesai Ditangani',
          pesan: `${current.ticket_number} (${current.gardu_induk?.nama_gi || 'GI'}) telah diselesaikan oleh ${data.teknisi_nama}.`,
          jenis_notifikasi: 'penyelesaian',
        });
      }

      return res.status(201).json({
        message: data.mark_complete
          ? 'Pengaduan berhasil ditandai Selesai.'
          : 'Catatan penanganan berhasil disimpan.',
        data: penRow,
      });
    }

    if (isEdgeBridgeConfigured) {
      const result = await callEdgeBridge('submit_penanganan', { id, ...data });
      return res.status(201).json({
        message: data.mark_complete
          ? 'Pengaduan berhasil ditandai Selesai.'
          : 'Catatan penanganan berhasil disimpan.',
        data: result.data,
      });
    }

    const found = demoStore.pengaduan.find((p) => p.id === id);
    if (!found) return res.status(404).json({ error: 'Pengaduan tidak ditemukan.' });

    const penRow = {
      id: newId(),
      pengaduan_id: id,
      teknisi_nama: data.teknisi_nama,
      hasil_pemeriksaan: data.hasil_pemeriksaan,
      dugaan_penyebab: data.dugaan_penyebab,
      tindakan_penanganan: data.tindakan_penanganan,
      hasil_pengujian_ulang: data.hasil_pengujian_ulang,
      keterangan_tambahan: data.keterangan_tambahan,
      waktu_penanganan: nowIso,
      created_at: nowIso,
    };
    demoStore.penanganan.unshift(penRow);

    const prevStatus = found.status;
    const nextStatus = data.mark_complete ? 'Selesai' : 'Dalam Penanganan';
    found.status = nextStatus;
    if (data.mark_complete) found.completed_at = nowIso;

    demoStore.riwayatStatus.unshift({
      id: newId(),
      pengaduan_id: id,
      user_nama: data.teknisi_nama,
      status_sebelumnya: prevStatus,
      status_baru: nextStatus,
      keterangan: data.mark_complete
        ? 'Checklist penyelesaian dikonfirmasi setelah pengujian ulang.'
        : 'Catatan pemeriksaan dan tindakan penanganan disimpan.',
      created_at: nowIso,
    });

    if (data.mark_complete) {
      const enriched = demoStore.enrichPengaduan(found);
      demoStore.pushNotifikasi({
        pengaduan_id: id,
        judul: 'Pengaduan Selesai Ditangani',
        pesan: `${found.ticket_number} (${enriched.nama_gi}) telah diselesaikan oleh ${data.teknisi_nama}.`,
        jenis_notifikasi: 'penyelesaian',
      });
    }

    return res.status(201).json({
      message: data.mark_complete
        ? 'Pengaduan berhasil ditandai Selesai.'
        : 'Catatan penanganan berhasil disimpan.',
      data: penRow,
    });
  } catch (err) {
    console.error('[POST /api/pengaduan/:id/penanganan]', err);
    return res.status(500).json({ error: 'Gagal menyimpan catatan penanganan.' });
  }
});

// DELETE /api/pengaduan/:id (khusus Admin)
router.delete('/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    if (isEdgeBridgeConfigured) {
      await callEdgeBridge('delete_pengaduan', { id });
      return res.json({ message: 'Pengaduan berhasil dihapus.' });
    }
    if (isSupabaseConfigured) {
      const { error } = await supabase.from('pengaduan').delete().eq('id', id);
      if (error) throw error;
      return res.json({ message: 'Pengaduan berhasil dihapus.' });
    }
    const idx = demoStore.pengaduan.findIndex((p) => p.id === id);
    if (idx === -1) return res.status(404).json({ error: 'Pengaduan tidak ditemukan.' });
    demoStore.pengaduan.splice(idx, 1);
    return res.json({ message: 'Pengaduan berhasil dihapus.' });
  } catch (err) {
    console.error('[DELETE /api/pengaduan/:id]', err);
    return res.status(500).json({ error: 'Gagal menghapus pengaduan.' });
  }
});

module.exports = router;

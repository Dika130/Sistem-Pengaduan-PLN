const express = require('express');
const { supabase, isSupabaseConfigured } = require('../config/supabase');
const { isEdgeBridgeConfigured, callEdgeBridge } = require('../config/edgeBridge');
const demoStore = require('../data/demoStore');
const { isSlaOverdue } = require('../utils/ticket');

const router = express.Router();

function buildSummary(list, giList) {
  const total = list.length;
  const baru = list.filter((p) => p.status === 'Baru').length;
  const belumSelesai = list.filter((p) => p.status !== 'Selesai' && p.status !== 'Ditolak').length;
  const dalamPemeriksaan = list.filter((p) => p.status === 'Dalam Pemeriksaan').length;
  const selesai = list.filter((p) => p.status === 'Selesai').length;
  const ditolak = list.filter((p) => p.status === 'Ditolak').length;
  const melewatiSla = list.filter((p) => isSlaOverdue(p)).length;
  const persentaseSelesai = total > 0 ? Number(((selesai / total) * 100).toFixed(1)) : 0;

  // Distribusi per Gardu Induk
  const giMap = new Map();
  giList.forEach((g) => giMap.set(g.id, { id: g.id, nama_gi: g.nama_gi, total: 0 }));
  list.forEach((p) => {
    const key = p.gardu_induk_id;
    if (key && giMap.has(key)) {
      giMap.get(key).total += 1;
    }
  });
  const byGi = Array.from(giMap.values()).sort((a, b) => b.total - a.total);

  // Tren per bulan (6 bulan terakhir)
  const months = [];
  const now = new Date();
  for (let i = 5; i >= 0; i -= 1) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const label = d.toLocaleDateString('id-ID', { month: 'short' });
    const ym = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    months.push({ ym, label, total: 0, selesai: 0 });
  }
  list.forEach((p) => {
    const d = new Date(p.created_at);
    const ym = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const slot = months.find((m) => m.ym === ym);
    if (slot) {
      slot.total += 1;
      if (p.status === 'Selesai') slot.selesai += 1;
    }
  });

  return {
    stats: {
      total,
      baru,
      belum_selesai: belumSelesai,
      dalam_pemeriksaan: dalamPemeriksaan,
      selesai,
      ditolak,
      melewati_sla: melewatiSla,
      persentase_selesai: persentaseSelesai,
    },
    charts: {
      trend_periode: months,
      by_gardu_induk: byGi,
    },
    mode: isSupabaseConfigured || isEdgeBridgeConfigured ? 'supabase' : 'demo',
  };
}

router.get('/summary', async (_req, res) => {
  try {
    if (isSupabaseConfigured) {
      const [{ data: list, error: e1 }, { data: giList, error: e2 }] = await Promise.all([
        supabase.from('pengaduan').select('*').order('created_at', { ascending: false }),
        supabase.from('gardu_induk').select('*').order('nama_gi', { ascending: true }),
      ]);
      if (e1) throw e1;
      if (e2) throw e2;
      return res.json(buildSummary(list || [], giList || []));
    }

    if (isEdgeBridgeConfigured) {
      const state = await callEdgeBridge('get_all_state');
      return res.json(buildSummary(state.pengaduan || [], state.gardu_induk || []));
    }

    return res.json(buildSummary(demoStore.pengaduan, demoStore.garduInduk));
  } catch (err) {
    console.error('[Dashboard Summary Error]', err);
    return res.status(500).json({ error: 'Gagal memuat ringkasan dashboard.' });
  }
});

module.exports = router;

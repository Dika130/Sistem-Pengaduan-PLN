const express = require('express');
const { supabase, isSupabaseConfigured } = require('../config/supabase');
const { isEdgeBridgeConfigured, callEdgeBridge } = require('../config/edgeBridge');
const demoStore = require('../data/demoStore');

const router = express.Router();

router.get('/', async (_req, res) => {
  try {
    if (isSupabaseConfigured) {
      const { data, error } = await supabase
        .from('notifikasi')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(30);
      if (error) throw error;
      return res.json({ data: data || [] });
    }
    if (isEdgeBridgeConfigured) {
      const state = await callEdgeBridge('get_all_state');
      return res.json({ data: state.notifikasi || [] });
    }
    return res.json({ data: demoStore.notifikasi.slice(0, 30) });
  } catch (err) {
    console.error('[GET /api/notifikasi]', err);
    return res.status(500).json({ error: 'Gagal memuat notifikasi.' });
  }
});

router.patch('/:id/read', async (req, res) => {
  try {
    const { id } = req.params;
    if (isSupabaseConfigured) {
      const { error } = await supabase.from('notifikasi').update({ is_read: true }).eq('id', id);
      if (error) throw error;
      return res.json({ message: 'Notifikasi ditandai sudah dibaca.' });
    }
    if (isEdgeBridgeConfigured) {
      await callEdgeBridge('mark_notif_read', { id });
      return res.json({ message: 'Notifikasi ditandai sudah dibaca.' });
    }
    const item = demoStore.notifikasi.find((n) => n.id === id);
    if (item) item.is_read = true;
    return res.json({ message: 'Notifikasi ditandai sudah dibaca.' });
  } catch (err) {
    console.error('[PATCH /api/notifikasi/:id/read]', err);
    return res.status(500).json({ error: 'Gagal memperbarui notifikasi.' });
  }
});

router.patch('/read-all', async (_req, res) => {
  try {
    if (isSupabaseConfigured) {
      const { error } = await supabase.from('notifikasi').update({ is_read: true }).eq('is_read', false);
      if (error) throw error;
      return res.json({ message: 'Semua notifikasi ditandai sudah dibaca.' });
    }
    if (isEdgeBridgeConfigured) {
      await callEdgeBridge('mark_notif_read', { all: true });
      return res.json({ message: 'Semua notifikasi ditandai sudah dibaca.' });
    }
    demoStore.notifikasi.forEach((n) => {
      n.is_read = true;
    });
    return res.json({ message: 'Semua notifikasi ditandai sudah dibaca.' });
  } catch (err) {
    console.error('[PATCH /api/notifikasi/read-all]', err);
    return res.status(500).json({ error: 'Gagal memperbarui notifikasi.' });
  }
});

module.exports = router;

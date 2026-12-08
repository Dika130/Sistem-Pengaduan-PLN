const express = require('express');
const { z } = require('zod');
const { supabase, isSupabaseConfigured } = require('../config/supabase');
const { isEdgeBridgeConfigured, callEdgeBridge } = require('../config/edgeBridge');
const demoStore = require('../data/demoStore');
const { newId } = require('../utils/ticket');

const router = express.Router();

const giSchema = z.object({
  nama_gi: z.string().min(2, 'Nama Gardu Induk wajib diisi'),
  lokasi: z.string().min(2, 'Lokasi wajib diisi'),
  keterangan: z.string().optional().default(''),
});

router.get('/', async (_req, res) => {
  try {
    if (isSupabaseConfigured) {
      const { data, error } = await supabase
        .from('gardu_induk')
        .select('*')
        .order('nama_gi', { ascending: true });
      if (error) throw error;
      return res.json({ data: data || [] });
    }
    if (isEdgeBridgeConfigured) {
      const state = await callEdgeBridge('get_all_state');
      return res.json({ data: state.gardu_induk || [] });
    }
    return res.json({ data: demoStore.garduInduk });
  } catch (err) {
    console.error('[GET /api/gardu-induk]', err);
    return res.status(500).json({ error: 'Gagal memuat data Gardu Induk.' });
  }
});

router.post('/', async (req, res) => {
  try {
    const parsed = giSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Data Gardu Induk tidak valid.', details: parsed.error.flatten().fieldErrors });
    }

    if (isSupabaseConfigured) {
      const { data, error } = await supabase
        .from('gardu_induk')
        .insert(parsed.data)
        .select('*')
        .single();
      if (error) throw error;
      return res.status(201).json({ data });
    }

    if (isEdgeBridgeConfigured) {
      const result = await callEdgeBridge('create_gi', parsed.data);
      return res.status(201).json({ data: result.data });
    }

    const created = { id: newId(), ...parsed.data, created_at: new Date().toISOString() };
    demoStore.garduInduk.push(created);
    return res.status(201).json({ data: created });
  } catch (err) {
    console.error('[POST /api/gardu-induk]', err);
    return res.status(500).json({ error: 'Gagal menambahkan Gardu Induk.' });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    if (isSupabaseConfigured) {
      const { error } = await supabase.from('gardu_induk').delete().eq('id', id);
      if (error) throw error;
      return res.json({ message: 'Gardu Induk dihapus.' });
    }

    if (isEdgeBridgeConfigured) {
      await callEdgeBridge('delete_gi', { id });
      return res.json({ message: 'Gardu Induk dihapus.' });
    }

    const idx = demoStore.garduInduk.findIndex((g) => g.id === id);
    if (idx === -1) return res.status(404).json({ error: 'Gardu Induk tidak ditemukan.' });
    demoStore.garduInduk.splice(idx, 1);
    return res.json({ message: 'Gardu Induk dihapus.' });
  } catch (err) {
    console.error('[DELETE /api/gardu-induk/:id]', err);
    return res.status(500).json({ error: 'Gagal menghapus Gardu Induk.' });
  }
});

module.exports = router;

const express = require('express');
const { z } = require('zod');
const { supabase, isSupabaseConfigured } = require('../config/supabase');
const { isEdgeBridgeConfigured, callEdgeBridge } = require('../config/edgeBridge');
const demoStore = require('../data/demoStore');
const { requireAuth, requireAdmin } = require('../middleware/auth');

const router = express.Router();

const slaSchema = z.object({
  default_sla_hours: z.coerce.number().int().min(1).max(720),
  warning_before_hours: z.coerce.number().int().min(0).max(168),
});

router.get('/', async (_req, res) => {
  try {
    if (isSupabaseConfigured) {
      const { data, error } = await supabase
        .from('sla_settings')
        .select('*')
        .eq('id', 1)
        .maybeSingle();
      if (error) throw error;
      return res.json({
        data: data || { id: 1, default_sla_hours: 24, warning_before_hours: 4 },
      });
    }
    if (isEdgeBridgeConfigured) {
      const state = await callEdgeBridge('get_all_state');
      return res.json({ data: state.sla_settings });
    }
    return res.json({ data: demoStore.slaSettings });
  } catch (err) {
    console.error('[GET /api/sla]', err);
    return res.status(500).json({ error: 'Gagal memuat pengaturan SLA.' });
  }
});

router.put('/', requireAuth, requireAdmin, async (req, res) => {
  try {
    const parsed = slaSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Nilai SLA tidak valid.', details: parsed.error.flatten().fieldErrors });
    }

    const updatedAt = new Date().toISOString();
    if (isSupabaseConfigured) {
      const { data, error } = await supabase
        .from('sla_settings')
        .upsert({ id: 1, ...parsed.data, updated_at: updatedAt })
        .select('*')
        .single();
      if (error) throw error;
      return res.json({ message: 'Pengaturan SLA disimpan.', data });
    }

    if (isEdgeBridgeConfigured) {
      const result = await callEdgeBridge('update_sla', parsed.data);
      return res.json({ message: 'Pengaturan SLA disimpan.', data: result.data });
    }

    demoStore.slaSettings.default_sla_hours = parsed.data.default_sla_hours;
    demoStore.slaSettings.warning_before_hours = parsed.data.warning_before_hours;
    demoStore.slaSettings.updated_at = updatedAt;
    return res.json({ message: 'Pengaturan SLA disimpan.', data: demoStore.slaSettings });
  } catch (err) {
    console.error('[PUT /api/sla]', err);
    return res.status(500).json({ error: 'Gagal menyimpan pengaturan SLA.' });
  }
});

module.exports = router;

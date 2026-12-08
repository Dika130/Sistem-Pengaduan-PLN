const express = require('express');
const crypto = require('crypto');
const { z } = require('zod');
const { supabase, isSupabaseConfigured } = require('../config/supabase');
const { isEdgeBridgeConfigured, callEdgeBridge } = require('../config/edgeBridge');
const demoStore = require('../data/demoStore');
const { newId } = require('../utils/ticket');
const { requireAuth, requireAdmin } = require('../middleware/auth');

const router = express.Router();

const createUserSchema = z.object({
  nama: z.string().min(2, 'Nama lengkap minimal 2 karakter'),
  username: z
    .string()
    .min(3, 'Username minimal 3 karakter')
    .regex(/^[a-zA-Z0-9._-]+$/, 'Username hanya boleh huruf, angka, titik, garis bawah, atau strip'),
  password: z.string().min(6, 'Password minimal 6 karakter'),
  role: z.enum(['admin', 'teknisi']),
});

const updateUserSchema = z.object({
  nama: z.string().min(2, 'Nama lengkap minimal 2 karakter'),
  username: z
    .string()
    .min(3, 'Username minimal 3 karakter')
    .regex(/^[a-zA-Z0-9._-]+$/, 'Username hanya boleh huruf, angka, titik, garis bawah, atau strip'),
  password: z
    .string()
    .optional()
    .default('')
    .refine((v) => v === '' || v.length >= 6, 'Password baru minimal 6 karakter'),
  role: z.enum(['admin', 'teknisi']),
});

router.use(requireAuth, requireAdmin);

router.get('/', async (_req, res) => {
  try {
    if (isEdgeBridgeConfigured) {
      const result = await callEdgeBridge('list_users');
      return res.json({ data: result.data || [] });
    }
    if (isSupabaseConfigured) {
      const { data, error } = await supabase
        .from('users')
        .select('id, nama, username, email, role, created_at')
        .order('created_at', { ascending: false });
      if (error) throw error;
      return res.json({ data: data || [] });
    }
    return res.json({
      data: demoStore.users.map(({ password_hash: _ph, ...u }) => u),
    });
  } catch (err) {
    console.error('[GET /api/users]', err);
    return res.status(500).json({ error: 'Gagal memuat daftar pengguna.' });
  }
});

router.post('/', async (req, res) => {
  try {
    const parsed = createUserSchema.safeParse(req.body);
    if (!parsed.success) {
      const firstErr = Object.values(parsed.error.flatten().fieldErrors)[0]?.[0];
      return res.status(400).json({ error: firstErr || 'Data akun tidak valid.' });
    }

    if (isEdgeBridgeConfigured) {
      const result = await callEdgeBridge('create_user', parsed.data);
      return res.status(201).json({ message: 'Akun berhasil dibuat.', data: result.data });
    }

    if (isSupabaseConfigured) {
      const salt = crypto.randomBytes(8).toString('hex');
      const hash = crypto
        .createHash('sha256')
        .update(`${salt}:${parsed.data.password}`)
        .digest('hex');
      const { data, error } = await supabase
        .from('users')
        .insert({
          nama: parsed.data.nama.trim(),
          username: parsed.data.username.trim().toLowerCase(),
          email: `${parsed.data.username.trim().toLowerCase()}@pln-uptbogor.local`,
          password_hash: `${salt}:${hash}`,
          role: parsed.data.role,
        })
        .select('id, nama, username, email, role, created_at')
        .single();
      if (error) throw error;
      return res.status(201).json({ message: 'Akun berhasil dibuat.', data });
    }

    return res.status(503).json({ error: 'Database belum terhubung.' });
  } catch (err) {
    const msg = err.message || 'Gagal membuat akun.';
    const status = msg.toLowerCase().includes('sudah digunakan') ? 409 : 500;
    return res.status(status).json({ error: msg });
  }
});

router.put('/:id', async (req, res) => {
  try {
    const parsed = updateUserSchema.safeParse(req.body);
    if (!parsed.success) {
      const firstErr = Object.values(parsed.error.flatten().fieldErrors)[0]?.[0];
      return res.status(400).json({ error: firstErr || 'Data akun tidak valid.' });
    }

    const { id } = req.params;
    const { nama, username, password, role } = parsed.data;

    if (isEdgeBridgeConfigured) {
      const result = await callEdgeBridge('update_user', {
        id,
        nama,
        username,
        password,
        role,
      });
      return res.json({ message: 'Akun berhasil diperbarui.', data: result.data });
    }

    if (isSupabaseConfigured) {
      const updates = {
        nama: nama.trim(),
        username: username.trim().toLowerCase(),
        role,
      };
      if (password && password.length > 0) {
        const salt = crypto.randomBytes(8).toString('hex');
        const hash = crypto
          .createHash('sha256')
          .update(`${salt}:${password}`)
          .digest('hex');
        updates.password_hash = `${salt}:${hash}`;
      }
      const { data, error } = await supabase
        .from('users')
        .update(updates)
        .eq('id', id)
        .select('id, nama, username, email, role, created_at')
        .single();
      if (error) throw error;
      return res.json({ message: 'Akun berhasil diperbarui.', data });
    }

    return res.status(503).json({ error: 'Database belum terhubung.' });
  } catch (err) {
    const msg = err.message || 'Gagal memperbarui akun.';
    const status = msg.toLowerCase().includes('sudah digunakan') ? 409 : 500;
    return res.status(status).json({ error: msg });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    if (req.user && req.user.id === id) {
      return res.status(400).json({ error: 'Tidak dapat menghapus akun sendiri yang sedang login.' });
    }

    if (isEdgeBridgeConfigured) {
      await callEdgeBridge('delete_user', { id });
      return res.json({ message: 'Akun berhasil dihapus.' });
    }

    if (isSupabaseConfigured) {
      const { error } = await supabase.from('users').delete().eq('id', id);
      if (error) throw error;
      return res.json({ message: 'Akun berhasil dihapus.' });
    }

    return res.status(503).json({ error: 'Database belum terhubung.' });
  } catch (err) {
    console.error('[DELETE /api/users/:id]', err);
    return res.status(500).json({ error: 'Gagal menghapus akun.' });
  }
});

module.exports = router;

const express = require('express');
const crypto = require('crypto');
const { z } = require('zod');
const { supabase, isSupabaseConfigured } = require('../config/supabase');
const { isEdgeBridgeConfigured, callEdgeBridge } = require('../config/edgeBridge');
const demoStore = require('../data/demoStore');
const { signToken } = require('../utils/token');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

const loginSchema = z.object({
  username: z.string().min(2, 'Username wajib diisi'),
  password: z.string().min(3, 'Password wajib diisi'),
});

function verifySaltedHash(password, stored) {
  if (!stored || !stored.includes(':')) return false;
  const [salt, expected] = stored.split(':');
  const actual = crypto.createHash('sha256').update(`${salt}:${password}`).digest('hex');
  return actual === expected;
}

router.post('/login', async (req, res) => {
  try {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Username dan password wajib diisi.' });
    }

    const { username, password } = parsed.data;

    if (isEdgeBridgeConfigured) {
      const result = await callEdgeBridge('login', { username, password });
      const token = signToken(result.user);
      return res.json({ token, user: result.user });
    }

    if (isSupabaseConfigured) {
      const { data: user, error } = await supabase
        .from('users')
        .select('id, nama, username, email, role, password_hash')
        .ilike('username', username.trim())
        .maybeSingle();

      if (error || !user || !verifySaltedHash(password, user.password_hash)) {
        return res.status(401).json({ error: 'Username atau password salah.' });
      }
      const { password_hash: _ph, ...safeUser } = user;
      return res.json({ token: signToken(safeUser), user: safeUser });
    }

    // Mode Demo (in-memory)
    const demoUser = demoStore.users.find(
      (u) => u.username.toLowerCase() === username.trim().toLowerCase()
    );
    if (!demoUser || !verifySaltedHash(password, demoUser.password_hash)) {
      return res.status(401).json({ error: 'Username atau password salah.' });
    }
    const { password_hash: _ph, ...safeDemo } = demoUser;
    return res.json({ token: signToken(safeDemo), user: safeDemo });
  } catch (err) {
    const msg = err.message || 'Username atau password salah.';
    const status = msg.toLowerCase().includes('salah') ? 401 : 500;
    return res.status(status).json({ error: msg });
  }
});

router.get('/me', requireAuth, (req, res) => {
  return res.json({ user: req.user });
});

module.exports = router;

require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { isSupabaseConfigured } = require('./config/supabase');
const { isEdgeBridgeConfigured } = require('./config/edgeBridge');
const { extractActor } = require('./middleware/auth');

const authRoutes = require('./routes/auth');
const usersRoutes = require('./routes/users');
const webhookRoutes = require('./routes/webhook');
const dashboardRoutes = require('./routes/dashboard');
const pengaduanRoutes = require('./routes/pengaduan');
const garduIndukRoutes = require('./routes/garduInduk');
const notifikasiRoutes = require('./routes/notifikasi');
const slaRoutes = require('./routes/sla');
const laporanRoutes = require('./routes/laporan');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(
  cors({
    origin: process.env.FRONTEND_URL ? [process.env.FRONTEND_URL, 'http://localhost:5173'] : '*',
  })
);
app.use(express.json({ limit: '2mb' }));
app.use(extractActor);

const isLiveSupabase = isSupabaseConfigured || isEdgeBridgeConfigured;

app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'PLN UPT Bogor - Backend Pengaduan Gangguan Jaringan',
    mode: isLiveSupabase ? 'supabase' : 'demo',
    timestamp: new Date().toISOString(),
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/users', usersRoutes);
app.use('/api/webhook', webhookRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/pengaduan', pengaduanRoutes);
app.use('/api/gardu-induk', garduIndukRoutes);
app.use('/api/notifikasi', notifikasiRoutes);
app.use('/api/sla', slaRoutes);
app.use('/api/laporan', laporanRoutes);

app.listen(PORT, () => {
  console.log(
    `[PLN UPT Bogor Backend] Berjalan di http://localhost:${PORT} (Mode: ${
      isSupabaseConfigured ? 'Supabase PostgreSQL' : 'Demo In-Memory'
    })`
  );
});

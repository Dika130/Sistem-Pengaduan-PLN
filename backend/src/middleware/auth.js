const { verifyToken } = require('../utils/token');

function verifyWebhookSecret(req, res, next) {
  const expected = process.env.WEBHOOK_SECRET || 'pln-upt-bogor-webhook-secret-2026';
  const provided = req.headers['x-webhook-secret'] || req.query.secret;

  if (!provided || provided !== expected) {
    return res.status(401).json({
      error: 'Unauthorized: X-Webhook-Secret tidak valid.',
    });
  }
  return next();
}

function extractActor(req, _res, next) {
  const authHeader = req.headers.authorization || '';
  if (authHeader.startsWith('Bearer ')) {
    const user = verifyToken(authHeader.slice(7));
    if (user) {
      req.user = user;
      req.actor = { nama: user.nama, role: user.role, username: user.username, id: user.id };
      return next();
    }
  }
  req.actor = {
    nama: req.headers['x-actor-name'] || 'Teknisi UPT Bogor',
    role: req.headers['x-actor-role'] || 'teknisi',
  };
  return next();
}

function requireAuth(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ error: 'Silakan login terlebih dahulu.' });
  }
  return next();
}

function requireAdmin(req, res, next) {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Akses ditolak. Khusus Admin.' });
  }
  return next();
}

module.exports = {
  verifyWebhookSecret,
  extractActor,
  requireAuth,
  requireAdmin,
};

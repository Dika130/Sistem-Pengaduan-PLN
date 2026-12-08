const edgeBaseUrl = process.env.SUPABASE_URL
  ? `${process.env.SUPABASE_URL}/functions/v1`
  : '';
const bridgeSecret =
  process.env.WEBHOOK_SECRET || 'pln-upt-bogor-webhook-secret-2026';

const isEdgeBridgeConfigured = Boolean(
  process.env.SUPABASE_URL && !process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function callEdgeBridge(action, payload = {}) {
  const res = await fetch(`${edgeBaseUrl}/pln-backend-bridge`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Backend-Secret': bridgeSecret,
    },
    body: JSON.stringify({ action, payload }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Edge bridge error (${res.status})`);
  }
  return data;
}

async function forwardGformToEdge(payload) {
  const res = await fetch(`${edgeBaseUrl}/gform-webhook`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Webhook-Secret': bridgeSecret,
    },
    body: JSON.stringify(payload),
  });
  const data = await res.json().catch(() => ({}));
  return { status: res.status, data };
}

module.exports = {
  isEdgeBridgeConfigured,
  callEdgeBridge,
  forwardGformToEdge,
};

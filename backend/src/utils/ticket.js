const crypto = require('crypto');

function generateTicketNumber(sequence) {
  const year = new Date().getFullYear();
  const padded = String(sequence).padStart(4, '0');
  return `TIK-${year}-${padded}`;
}

function computeSlaDeadline(fromDate, slaHours = 24) {
  const base = fromDate ? new Date(fromDate) : new Date();
  return new Date(base.getTime() + slaHours * 60 * 60 * 1000).toISOString();
}

function isSlaOverdue(pengaduan) {
  if (!pengaduan || pengaduan.status === 'Selesai') return false;
  if (!pengaduan.sla_deadline) return false;
  return new Date(pengaduan.sla_deadline).getTime() < Date.now();
}

function newId() {
  return crypto.randomUUID();
}

module.exports = {
  generateTicketNumber,
  computeSlaDeadline,
  isSlaOverdue,
  newId,
};

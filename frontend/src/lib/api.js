const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

let authToken = localStorage.getItem('pln_auth_token') || '';

export function setAuthToken(token) {
  authToken = token || '';
  if (token) {
    localStorage.setItem('pln_auth_token', token);
  } else {
    localStorage.removeItem('pln_auth_token');
  }
}

export function getAuthToken() {
  return authToken;
}

async function request(path, options = {}) {
  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
      ...(options.headers || {}),
    },
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request gagal (${res.status})`);
  }
  return data;
}

export const api = {
  login: (payload) =>
    request('/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  getMe: () => request('/auth/me'),
  getUsers: () => request('/users'),
  createUser: (payload) =>
    request('/users', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateUser: (id, payload) =>
    request(`/users/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  deleteUser: (id) => request(`/users/${id}`, { method: 'DELETE' }),
  getDashboardSummary: () => request('/dashboard/summary'),
  getPengaduan: (params = {}) => {
    const qs = new URLSearchParams(
      Object.entries(params).filter(([, v]) => v !== undefined && v !== '' && v !== 'Semua')
    ).toString();
    return request(`/pengaduan${qs ? `?${qs}` : ''}`);
  },
  getPengaduanDetail: (id) => request(`/pengaduan/${id}`),
  updateStatus: (id, payload) =>
    request(`/pengaduan/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  submitPenanganan: (id, payload) =>
    request(`/pengaduan/${id}/penanganan`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  deletePengaduan: (id) => request(`/pengaduan/${id}`, { method: 'DELETE' }),
  getGarduInduk: () => request('/gardu-induk'),
  createGarduInduk: (payload) =>
    request('/gardu-induk', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  deleteGarduInduk: (id) => request(`/gardu-induk/${id}`, { method: 'DELETE' }),
  getNotifikasi: () => request('/notifikasi'),
  markNotifRead: (id) => request(`/notifikasi/${id}/read`, { method: 'PATCH' }),
  markAllNotifRead: () => request('/notifikasi/read-all', { method: 'PATCH' }),
  getSla: () => request('/sla'),
  updateSla: (payload) =>
    request('/sla', {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  getLaporan: (params = {}) => {
    const qs = new URLSearchParams(
      Object.entries(params).filter(([, v]) => v !== undefined && v !== '' && v !== 'Semua')
    ).toString();
    return request(`/laporan${qs ? `?${qs}` : ''}`);
  },
  getExportCsvUrl: (params = {}) => {
    const qs = new URLSearchParams(
      Object.entries(params).filter(([, v]) => v !== undefined && v !== '' && v !== 'Semua')
    ).toString();
    return `${API_URL}/laporan/export/csv${qs ? `?${qs}` : ''}`;
  },
};

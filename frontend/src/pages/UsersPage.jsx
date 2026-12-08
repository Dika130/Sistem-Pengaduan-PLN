import React, { useCallback, useEffect, useRef, useState } from 'react';
import { UserPlus, Trash2, Eye, EyeOff, Pencil, X, Save, Search } from 'lucide-react';
import { api } from '../lib/api';
import { formatWib } from '../lib/format';
import Pagination from '../components/Pagination';

const PAGE_SIZE = 20;

export default function UsersPage({ currentUser, refreshKey, onCurrentUserUpdated, onNotify }) {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  // Create form state
  const [nama, setNama] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('teknisi');
  const [showPw, setShowPw] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  // Edit modal state
  const editDialogRef = useRef(null);
  const [editTarget, setEditTarget] = useState(null);
  const [editNama, setEditNama] = useState('');
  const [editUsername, setEditUsername] = useState('');
  const [editPassword, setEditPassword] = useState('');
  const [editRole, setEditRole] = useState('teknisi');
  const [showEditPw, setShowEditPw] = useState(false);
  const [editSaving, setEditSaving] = useState(false);
  const [editError, setEditError] = useState('');

  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.getUsers();
      setUsers(res.data || []);
    } catch (err) {
      onNotify(err.message);
    } finally {
      setLoading(false);
    }
  }, [onNotify]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers, refreshKey]);

  useEffect(() => {
    setPage(1);
  }, [search]);

  useEffect(() => {
    const dialog = editDialogRef.current;
    if (!dialog) return;
    if (editTarget) {
      setEditNama(editTarget.nama || '');
      setEditUsername(editTarget.username || '');
      setEditPassword('');
      setEditRole(editTarget.role || 'teknisi');
      setShowEditPw(false);
      setEditError('');
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [editTarget]);

  async function handleCreate(e) {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      await api.createUser({ nama, username, password, role });
      setNama('');
      setUsername('');
      setPassword('');
      setRole('teknisi');
      onNotify('Akun pengguna baru berhasil dibuat.');
      await loadUsers();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleUpdate(e) {
    e.preventDefault();
    if (!editTarget) return;
    setEditSaving(true);
    setEditError('');
    try {
      const res = await api.updateUser(editTarget.id, {
        nama: editNama,
        username: editUsername,
        password: editPassword,
        role: editRole,
      });
      if (editTarget.id === currentUser.id && res.data && onCurrentUserUpdated) {
        onCurrentUserUpdated(res.data);
      }
      setEditTarget(null);
      onNotify('Data akun berhasil diperbarui di Supabase.');
      await loadUsers();
    } catch (err) {
      setEditError(err.message);
    } finally {
      setEditSaving(false);
    }
  }

  async function handleDelete(id, uname) {
    try {
      await api.deleteUser(id);
      onNotify(`Akun "${uname}" berhasil dihapus.`);
      await loadUsers();
    } catch (err) {
      onNotify(err.message);
    }
  }

  const q = search.trim().toLowerCase();
  const filteredUsers = q
    ? users.filter(
        (u) =>
          (u.nama || '').toLowerCase().includes(q) ||
          (u.username || '').toLowerCase().includes(q) ||
          (u.role || '').toLowerCase().includes(q)
      )
    : users;

  const totalPages = Math.max(1, Math.ceil(filteredUsers.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const displayed = filteredUsers.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <section className="card">
        <div className="card-header">
          <h2 className="card-title">Buat Akun Pengguna Baru (Admin / Teknisi)</h2>
        </div>

        {error && (
          <div className="notif-card melewati_sla" role="alert" style={{ marginBottom: 14 }}>
            {error}
          </div>
        )}

        <form onSubmit={handleCreate} className="form-grid">
          <div className="field">
            <label htmlFor="u-nama">Nama Lengkap *</label>
            <input
              id="u-nama"
              className="text-input"
              required
              minLength={2}
              placeholder="Contoh: Rahmat Hidayat"
              value={nama}
              onChange={(e) => setNama(e.target.value)}
            />
          </div>

          <div className="field">
            <label htmlFor="u-role">Peran (Role) *</label>
            <select
              id="u-role"
              className="select-input"
              value={role}
              onChange={(e) => setRole(e.target.value)}
            >
              <option value="teknisi">Teknisi</option>
              <option value="admin">Admin</option>
            </select>
          </div>

          <div className="field">
            <label htmlFor="u-username">Username *</label>
            <input
              id="u-username"
              className="text-input"
              required
              minLength={3}
              placeholder="Contoh: rahmat.teknisi"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
            />
          </div>

          <div className="field">
            <label htmlFor="u-password">Password *</label>
            <div className="password-wrap">
              <input
                id="u-password"
                type={showPw ? 'text' : 'password'}
                className="text-input"
                required
                minLength={6}
                placeholder="Minimal 6 karakter"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <button
                type="button"
                className="pw-toggle"
                aria-label={showPw ? 'Sembunyikan password' : 'Lihat password'}
                onClick={() => setShowPw((v) => !v)}
              >
                {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          <div className="field full" style={{ alignItems: 'flex-end' }}>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              <UserPlus size={16} />
              {saving ? 'Menyimpan...' : 'Buat Akun'}
            </button>
          </div>
        </form>
      </section>

      <section className="card">
        <div className="card-header">
          <h2 className="card-title">Daftar Akun Pengguna</h2>
          <label className="search-box" aria-label="Cari pengguna">
            <Search size={15} aria-hidden="true" />
            <input
              type="search"
              placeholder="Cari nama, username, peran..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </label>
        </div>

        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th scope="col">Nama</th>
                <th scope="col">Username</th>
                <th scope="col">Peran</th>
                <th scope="col">Dibuat</th>
                <th scope="col">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={5} style={{ textAlign: 'center', padding: 24 }}>
                    Memuat daftar akun...
                  </td>
                </tr>
              ) : displayed.length === 0 ? (
                <tr>
                  <td colSpan={5} style={{ textAlign: 'center', padding: 24, color: 'var(--text-muted)' }}>
                    Belum ada pengguna.
                  </td>
                </tr>
              ) : (
                displayed.map((u) => (
                  <tr key={u.id}>
                    <td style={{ fontWeight: 700 }}>{u.nama}</td>
                    <td>
                      <code>{u.username || '-'}</code>
                    </td>
                    <td>
                      <span className={`badge ${u.role === 'admin' ? 'badge-pemeriksaan' : 'badge-baru'}`}>
                        {u.role === 'admin' ? 'Admin' : 'Teknisi'}
                      </span>
                    </td>
                    <td style={{ whiteSpace: 'nowrap', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                      {formatWib(u.created_at)}
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          onClick={() => setEditTarget(u)}
                        >
                          <Pencil size={14} />
                          Edit
                        </button>
                        {u.id !== currentUser.id && (
                          <button
                            type="button"
                            className="btn btn-danger-outline btn-sm"
                            onClick={() => handleDelete(u.id, u.username || u.nama)}
                          >
                            <Trash2 size={14} />
                            Hapus
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <Pagination
          totalItems={filteredUsers.length}
          pageSize={PAGE_SIZE}
          currentPage={safePage}
          onPageChange={setPage}
        />
      </section>

      <dialog
        ref={editDialogRef}
        className="app-dialog"
        onCancel={(e) => {
          e.preventDefault();
          setEditTarget(null);
        }}
        onClick={(e) => {
          if (e.target === editDialogRef.current) setEditTarget(null);
        }}
      >
        {editTarget && (
          <form onSubmit={handleUpdate}>
            <div className="dialog-head">
              <h3>Edit Akun — @{editTarget.username}</h3>
              <button
                type="button"
                className="icon-btn"
                aria-label="Tutup dialog"
                onClick={() => setEditTarget(null)}
              >
                <X size={16} />
              </button>
            </div>

            <div className="dialog-body">
              {editError && (
                <div className="notif-card melewati_sla" role="alert">
                  {editError}
                </div>
              )}

              <div className="form-grid">
                <div className="field">
                  <label htmlFor="edit-nama">Nama Lengkap *</label>
                  <input
                    id="edit-nama"
                    className="text-input"
                    required
                    minLength={2}
                    value={editNama}
                    onChange={(e) => setEditNama(e.target.value)}
                  />
                </div>

                <div className="field">
                  <label htmlFor="edit-role">Peran (Role) *</label>
                  <select
                    id="edit-role"
                    className="select-input"
                    value={editRole}
                    disabled={editTarget.id === currentUser.id}
                    onChange={(e) => setEditRole(e.target.value)}
                  >
                    <option value="teknisi">Teknisi</option>
                    <option value="admin">Admin</option>
                  </select>
                </div>

                <div className="field full">
                  <label htmlFor="edit-username">Username *</label>
                  <input
                    id="edit-username"
                    className="text-input"
                    required
                    minLength={3}
                    value={editUsername}
                    onChange={(e) => setEditUsername(e.target.value)}
                  />
                </div>

                <div className="field full">
                  <label htmlFor="edit-password">
                    Password Baru (kosongkan jika tidak ingin mengubah)
                  </label>
                  <div className="password-wrap">
                    <input
                      id="edit-password"
                      type={showEditPw ? 'text' : 'password'}
                      className="text-input"
                      minLength={editPassword ? 6 : undefined}
                      placeholder="Minimal 6 karakter (disimpan ter-hash di Supabase)"
                      value={editPassword}
                      onChange={(e) => setEditPassword(e.target.value)}
                    />
                    <button
                      type="button"
                      className="pw-toggle"
                      aria-label={showEditPw ? 'Sembunyikan password' : 'Lihat password'}
                      onClick={() => setShowEditPw((v) => !v)}
                    >
                      {showEditPw ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <div className="dialog-foot">
              <button type="button" className="btn btn-outline" onClick={() => setEditTarget(null)}>
                Batal
              </button>
              <button type="submit" className="btn btn-primary" disabled={editSaving}>
                <Save size={15} />
                {editSaving ? 'Menyimpan...' : 'Simpan Perubahan'}
              </button>
            </div>
          </form>
        )}
      </dialog>
    </div>
  );
}

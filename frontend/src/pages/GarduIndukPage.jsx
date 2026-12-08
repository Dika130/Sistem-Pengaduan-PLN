import React, { useEffect, useState } from 'react';
import { Plus, Trash2, Search } from 'lucide-react';
import Pagination from '../components/Pagination';

const PAGE_SIZE = 20;

export default function GarduIndukPage({ garduIndukList, isAdmin, onCreate, onDelete }) {
  const [namaGi, setNamaGi] = useState('');
  const [lokasi, setLokasi] = useState('');
  const [keterangan, setKeterangan] = useState('');
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  useEffect(() => {
    setPage(1);
  }, [search]);

  const q = search.trim().toLowerCase();
  const filteredGi = q
    ? garduIndukList.filter(
        (gi) =>
          (gi.nama_gi || '').toLowerCase().includes(q) ||
          (gi.lokasi || '').toLowerCase().includes(q) ||
          (gi.keterangan || '').toLowerCase().includes(q)
      )
    : garduIndukList;

  const totalPages = Math.max(1, Math.ceil(filteredGi.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const displayedGi = filteredGi.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  async function handleAdd(e) {
    e.preventDefault();
    setSaving(true);
    try {
      await onCreate({ nama_gi: namaGi, lokasi, keterangan });
      setNamaGi('');
      setLokasi('');
      setKeterangan('');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      {isAdmin && (
        <section className="card">
          <div className="card-header">
            <h2 className="card-title">Tambah Gardu Induk (GI)</h2>
          </div>
          <form onSubmit={handleAdd} className="form-grid">
            <div className="field">
              <label htmlFor="gi-nama">Nama GI *</label>
              <input
                id="gi-nama"
                className="text-input"
                required
                placeholder="Contoh: GI Cileungsi"
                value={namaGi}
                onChange={(e) => setNamaGi(e.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="gi-lokasi">Lokasi *</label>
              <input
                id="gi-lokasi"
                className="text-input"
                required
                placeholder="Contoh: Cileungsi, Kab. Bogor"
                value={lokasi}
                onChange={(e) => setLokasi(e.target.value)}
              />
            </div>
            <div className="field full">
              <label htmlFor="gi-ket">Keterangan</label>
              <input
                id="gi-ket"
                className="text-input"
                placeholder="Keterangan tambahan (opsional)"
                value={keterangan}
                onChange={(e) => setKeterangan(e.target.value)}
              />
            </div>
            <div className="field full" style={{ alignItems: 'flex-end' }}>
              <button type="submit" className="btn btn-primary" disabled={saving}>
                <Plus size={16} />
                {saving ? 'Menyimpan...' : 'Tambah GI'}
              </button>
            </div>
          </form>
        </section>
      )}

      <section className="card">
        <div className="card-header">
          <h2 className="card-title">Daftar Gardu Induk Wilayah UPT Bogor</h2>
          <label className="search-box" aria-label="Cari Gardu Induk">
            <Search size={15} aria-hidden="true" />
            <input
              type="search"
              placeholder="Cari nama GI, lokasi..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </label>
        </div>
        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th scope="col">Nama Gardu Induk</th>
                <th scope="col">Lokasi</th>
                <th scope="col">Keterangan</th>
                {isAdmin && <th scope="col">Aksi</th>}
              </tr>
            </thead>
            <tbody>
              {displayedGi.length === 0 ? (
                <tr>
                  <td colSpan={isAdmin ? 4 : 3} style={{ textAlign: 'center', padding: 24, color: 'var(--text-muted)' }}>
                    Tidak ada data Gardu Induk yang sesuai.
                  </td>
                </tr>
              ) : (
                displayedGi.map((gi) => (
                  <tr key={gi.id}>
                    <td style={{ fontWeight: 700 }}>{gi.nama_gi}</td>
                    <td>{gi.lokasi}</td>
                    <td>{gi.keterangan || '-'}</td>
                    {isAdmin && (
                      <td>
                        <button
                          type="button"
                          className="btn btn-danger-outline btn-sm"
                          onClick={() => {
                            if (window.confirm(`Hapus Gardu Induk "${gi.nama_gi}"?`)) {
                              onDelete(gi.id);
                            }
                          }}
                        >
                          <Trash2 size={14} />
                          Hapus
                        </button>
                      </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <Pagination
          totalItems={filteredGi.length}
          pageSize={PAGE_SIZE}
          currentPage={safePage}
          onPageChange={setPage}
        />
      </section>
    </div>
  );
}

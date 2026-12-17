import React, { useCallback, useEffect, useState } from 'react';
import { Download, Printer, Search, Trash2 } from 'lucide-react';
import { api } from '../lib/api';
import { formatWib, statusBadgeClass } from '../lib/format';
import Pagination from '../components/Pagination';

const PAGE_SIZE = 20;

export default function ReportsPage({ garduIndukList, isAdmin, refreshKey, onDeletePengaduan }) {
  const [filters, setFilters] = useState({
    startDate: '',
    endDate: '',
    giId: 'Semua',
    status: 'Semua',
  });
  const [search, setSearch] = useState('');
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);

  const loadReport = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.getLaporan(filters);
      setRows(res.data || []);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    setPage(1);
    loadReport();
  }, [loadReport, refreshKey]);

  useEffect(() => {
    setPage(1);
  }, [search]);

  const q = search.trim().toLowerCase();
  const filteredRows = q
    ? rows.filter(
        (r) =>
          (r.ticket_number || '').toLowerCase().includes(q) ||
          (r.nama_pelapor || '').toLowerCase().includes(q) ||
          (r.nama_gi || '').toLowerCase().includes(q) ||
          (r.jenis_gangguan || '').toLowerCase().includes(q) ||
          (r.teknisi_nama || '').toLowerCase().includes(q)
      )
    : rows;

  const totalPages = Math.max(1, Math.ceil(filteredRows.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const displayedRows = filteredRows.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);
  const exportUrl = api.getExportCsvUrl(filters);

  async function handleDelete(item) {
    if (!window.confirm(`Hapus data rekap pengaduan ${item.ticket_number}?`)) return;
    await onDeletePengaduan(item.id, item.ticket_number);
    await loadReport();
  }

  return (
    <section className="card">
      <div className="card-header">
        <div>
          <h2 className="card-title">Laporan & Rekapitulasi Pengaduan</h2>
          <p style={{ margin: '4px 0 0', fontSize: '0.82rem', color: 'var(--text-muted)' }}>
            PT PLN (Persero) UPT Bogor — Rekap gangguan jaringan internet per periode & Gardu Induk
          </p>
        </div>
        <div className="filters-row no-print">
          <a href={exportUrl} className="btn btn-primary btn-sm" download>
            <Download size={15} />
            Ekspor Excel (CSV)
          </a>
          <button type="button" className="btn btn-outline btn-sm" onClick={() => window.print()}>
            <Printer size={15} />
            Cetak / PDF
          </button>
        </div>
      </div>

      <div className="filters-row no-print" style={{ marginBottom: 16 }}>
        <label className="search-box" aria-label="Cari laporan rekap">
          <Search size={15} aria-hidden="true" />
          <input
            type="search"
            placeholder="Cari tiket, pelapor, GI, teknisi..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </label>
        <input
          type="date"
          className="text-input"
          aria-label="Tanggal mulai"
          value={filters.startDate}
          onChange={(e) => setFilters({ ...filters, startDate: e.target.value })}
        />
        <input
          type="date"
          className="text-input"
          aria-label="Tanggal akhir"
          value={filters.endDate}
          onChange={(e) => setFilters({ ...filters, endDate: e.target.value })}
        />
        <select
          className="select-input"
          aria-label="Filter Gardu Induk"
          value={filters.giId}
          onChange={(e) => setFilters({ ...filters, giId: e.target.value })}
        >
          <option value="Semua">Semua GI</option>
          {garduIndukList.map((gi) => (
            <option key={gi.id} value={gi.id}>
              {gi.nama_gi}
            </option>
          ))}
        </select>
        <select
          className="select-input"
          aria-label="Filter Status"
          value={filters.status}
          onChange={(e) => setFilters({ ...filters, status: e.target.value })}
        >
          <option value="Semua">Semua Status</option>
          <option value="Baru">Baru</option>
          <option value="Menunggu Pemeriksaan">Menunggu Pemeriksaan</option>
          <option value="Dalam Pemeriksaan">Dalam Pemeriksaan</option>
          <option value="Dalam Penanganan">Dalam Penanganan</option>
          <option value="Selesai">Selesai</option>
          <option value="Ditolak">Ditolak (&gt; 7 Hari SLA)</option>
        </select>
      </div>

      <div className="table-scroll">
        <table className="data-table">
          <thead>
            <tr>
              <th scope="col">No. Tiket</th>
              <th scope="col">Tanggal</th>
              <th scope="col">Pelapor</th>
              <th scope="col">Gardu Induk</th>
              <th scope="col">Jenis Gangguan</th>
              <th scope="col">Teknisi</th>
              <th scope="col">Status</th>
              <th scope="col">Waktu Selesai</th>
              {isAdmin && <th scope="col" className="no-print">Aksi</th>}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={isAdmin ? 9 : 8} style={{ textAlign: 'center', padding: 24 }}>
                  Memuat laporan...
                </td>
              </tr>
            ) : displayedRows.length === 0 ? (
              <tr>
                <td colSpan={isAdmin ? 9 : 8} style={{ textAlign: 'center', padding: 24, color: 'var(--text-muted)' }}>
                  Tidak ada data laporan pada filter ini.
                </td>
              </tr>
            ) : (
              displayedRows.map((r) => (
                <tr key={r.id}>
                  <td className="ticket-code">{r.ticket_number}</td>
                  <td style={{ whiteSpace: 'nowrap', fontSize: '0.8rem' }}>{formatWib(r.created_at)}</td>
                  <td>{r.nama_pelapor}</td>
                  <td>{r.nama_gi}</td>
                  <td>{r.jenis_gangguan}</td>
                  <td>{r.teknisi_nama}</td>
                  <td>
                    <span className={statusBadgeClass(r.status)}>{r.status}</span>
                  </td>
                  <td style={{ whiteSpace: 'nowrap', fontSize: '0.8rem' }}>
                    {formatWib(r.completed_at)}
                  </td>
                  {isAdmin && (
                    <td className="no-print">
                      <button
                        type="button"
                        className="btn btn-danger-outline btn-sm"
                        onClick={() => handleDelete(r)}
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
        totalItems={filteredRows.length}
        pageSize={PAGE_SIZE}
        currentPage={safePage}
        onPageChange={setPage}
      />
    </section>
  );
}

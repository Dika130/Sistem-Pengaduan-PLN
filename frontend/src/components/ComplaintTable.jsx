import React, { useEffect, useState } from 'react';
import { Search, Trash2 } from 'lucide-react';
import { statusBadgeClass, formatWib, formatSlaRemaining } from '../lib/format';
import Pagination from './Pagination';

const PAGE_SIZE = 20;

export default function ComplaintTable({
  title,
  items,
  garduIndukList,
  statusFilter,
  onStatusFilterChange,
  giFilter,
  onGiFilterChange,
  showChecklist = true,
  showSearch = true,
  canDelete = false,
  enablePagination = true,
  onCheckComplete,
  onOpenDetail,
  onDelete,
}) {
  const [page, setPage] = useState(1);
  const [localSearch, setLocalSearch] = useState('');

  useEffect(() => {
    setPage(1);
  }, [statusFilter, giFilter, localSearch, title]);

  const q = localSearch.trim().toLowerCase();
  const filteredItems = q
    ? items.filter(
        (item) =>
          (item.ticket_number || '').toLowerCase().includes(q) ||
          (item.nama_pelapor || '').toLowerCase().includes(q) ||
          (item.unit_pelapor || '').toLowerCase().includes(q) ||
          (item.nama_gi || '').toLowerCase().includes(q) ||
          (item.jenis_gangguan || '').toLowerCase().includes(q)
      )
    : items;

  const totalPages = Math.max(1, Math.ceil(filteredItems.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const displayedItems = enablePagination
    ? filteredItems.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)
    : filteredItems;

  return (
    <section className="card" aria-label={title}>
      <div className="card-header">
        <h2 className="card-title">{title}</h2>
        <div className="filters-row">
          {showSearch && (
            <label className="search-box" aria-label="Cari pengaduan">
              <Search size={15} aria-hidden="true" />
              <input
                type="search"
                placeholder="Cari tiket, GI, pelapor..."
                value={localSearch}
                onChange={(e) => setLocalSearch(e.target.value)}
              />
            </label>
          )}

          <select
            className="select-input"
            aria-label="Filter status pengaduan"
            value={statusFilter}
            onChange={(e) => onStatusFilterChange(e.target.value)}
          >
            <option value="Semua">Semua Status</option>
            <option value="Baru">Baru</option>
            <option value="Menunggu Pemeriksaan">Menunggu Pemeriksaan</option>
            <option value="Dalam Pemeriksaan">Dalam Pemeriksaan</option>
            <option value="Dalam Penanganan">Dalam Penanganan</option>
            <option value="Melewati SLA">Melewati SLA</option>
            {!showChecklist && <option value="Selesai">Selesai</option>}
            {!showChecklist && <option value="Ditolak">Ditolak (&gt; 7 Hari SLA)</option>}
          </select>

          <select
            className="select-input"
            aria-label="Filter Gardu Induk"
            value={giFilter}
            onChange={(e) => onGiFilterChange(e.target.value)}
          >
            <option value="Semua">Semua GI</option>
            {garduIndukList.map((gi) => (
              <option key={gi.id} value={gi.id}>
                {gi.nama_gi}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="table-scroll">
        <table className="data-table">
          <thead>
            <tr>
              {showChecklist && (
                <th scope="col" style={{ width: 42 }}>
                  Selesai
                </th>
              )}
              <th scope="col">No. Tiket</th>
              <th scope="col">Gardu Induk</th>
              <th scope="col">Jenis Gangguan</th>
              <th scope="col">Pelapor</th>
              <th scope="col">Status</th>
              <th scope="col">Waktu Masuk</th>
              <th scope="col">Aksi</th>
            </tr>
          </thead>
          <tbody>
            {displayedItems.length === 0 ? (
              <tr>
                <td
                  colSpan={showChecklist ? 8 : 7}
                  style={{ textAlign: 'center', padding: 28, color: 'var(--text-muted)' }}
                >
                  Tidak ada pengaduan yang sesuai filter.
                </td>
              </tr>
            ) : (
              displayedItems.map((item) => (
                <tr key={item.id}>
                  {showChecklist && (
                    <td>
                      <input
                        type="checkbox"
                        className="check-btn"
                        checked={item.status === 'Selesai'}
                        disabled={item.status === 'Selesai'}
                        aria-label={`Tandai tiket ${item.ticket_number} selesai`}
                        onChange={() => onCheckComplete(item)}
                      />
                    </td>
                  )}
                  <td className="ticket-code">{item.ticket_number}</td>
                  <td>{item.nama_gi}</td>
                  <td>{item.jenis_gangguan}</td>
                  <td>{item.nama_pelapor}</td>
                  <td>
                    <div className="badge-group">
                      <span className={statusBadgeClass(item.status)}>{item.status}</span>
                      {item.is_overdue && <span className="badge badge-sla">Melewati SLA</span>}
                      {!item.is_overdue &&
                        item.status !== 'Selesai' &&
                        item.status !== 'Ditolak' &&
                        formatSlaRemaining(item.sla_remaining_ms) && (
                          <span className="badge badge-sla-ok">
                            {formatSlaRemaining(item.sla_remaining_ms)}
                          </span>
                        )}
                    </div>
                    {['Menunggu Pemeriksaan', 'Dalam Pemeriksaan', 'Dalam Penanganan'].includes(
                      item.status
                    ) &&
                      item.teknisi_penanggung_jawab && (
                        <div className="teknisi-tag">
                          Teknisi: {item.teknisi_penanggung_jawab}
                        </div>
                      )}
                    {item.status === 'Selesai' && item.teknisi_penanggung_jawab && (
                      <div className="teknisi-tag">
                        Diselesaikan oleh: {item.teknisi_penanggung_jawab}
                      </div>
                    )}
                  </td>
                  <td style={{ whiteSpace: 'nowrap', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                    {formatWib(item.created_at)}
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => onOpenDetail(item.id)}
                      >
                        Detail
                      </button>
                      {canDelete && onDelete && (
                        <button
                          type="button"
                          className="btn btn-danger-outline btn-sm"
                          onClick={() => {
                            if (window.confirm(`Hapus pengaduan ${item.ticket_number}?`)) {
                              onDelete(item.id, item.ticket_number);
                            }
                          }}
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

      {enablePagination && (
        <Pagination
          totalItems={filteredItems.length}
          pageSize={PAGE_SIZE}
          currentPage={safePage}
          onPageChange={setPage}
        />
      )}
    </section>
  );
}

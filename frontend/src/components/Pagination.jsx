import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

export default function Pagination({ totalItems, pageSize = 20, currentPage, onPageChange }) {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  if (totalItems === 0) return null;

  const start = (currentPage - 1) * pageSize + 1;
  const end = Math.min(currentPage * pageSize, totalItems);

  const pages = [];
  for (let i = 1; i <= totalPages; i += 1) {
    pages.push(i);
  }

  return (
    <nav className="pagination-bar no-print" aria-label="Navigasi halaman tabel">
      <span className="pagination-info">
        Menampilkan <strong>{start}–{end}</strong> dari <strong>{totalItems}</strong> data
      </span>

      <div className="pagination-controls">
        <button
          type="button"
          className="btn btn-outline btn-sm"
          disabled={currentPage <= 1}
          onClick={() => onPageChange(currentPage - 1)}
          aria-label="Halaman sebelumnya"
        >
          <ChevronLeft size={15} />
          Sebelumnya
        </button>

        {pages.map((p) => (
          <button
            key={p}
            type="button"
            className={`btn btn-sm ${p === currentPage ? 'btn-primary' : 'btn-outline'}`}
            aria-current={p === currentPage ? 'page' : undefined}
            onClick={() => onPageChange(p)}
          >
            {p}
          </button>
        ))}

        <button
          type="button"
          className="btn btn-outline btn-sm"
          disabled={currentPage >= totalPages}
          onClick={() => onPageChange(currentPage + 1)}
          aria-label="Halaman selanjutnya"
        >
          Selanjutnya
          <ChevronRight size={15} />
        </button>
      </div>
    </nav>
  );
}

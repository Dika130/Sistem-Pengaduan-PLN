import React from 'react';
import { Menu, RefreshCw } from 'lucide-react';

const PAGE_TITLES = {
  dashboard: 'Dashboard Gangguan Jaringan',
  aktif: 'Pengaduan Aktif & Checklist',
  riwayat: 'Riwayat Pengaduan',
  gi: 'Data Gardu Induk (GI)',
  laporan: 'Laporan & Rekapitulasi',
  sla: 'Pengaturan SLA',
  users: 'Kelola Pengguna',
};

export default function Topbar({
  activePage,
  refreshing,
  onRefresh,
  onToggleMobile,
}) {
  return (
    <header className="topbar">
      <div className="topbar-left">
        <button
          type="button"
          className="icon-btn mobile-menu-btn"
          aria-label="Buka menu navigasi"
          onClick={onToggleMobile}
        >
          <Menu size={18} />
        </button>
        <h1 className="topbar-title">{PAGE_TITLES[activePage] || 'Dashboard'}</h1>
      </div>

      <div className="topbar-right">
        <button
          type="button"
          className="btn btn-outline btn-sm"
          title="Muat ulang data"
          aria-label="Muat ulang data"
          disabled={refreshing}
          onClick={onRefresh}
        >
          <RefreshCw size={15} className={refreshing ? 'icon-spin' : ''} aria-hidden="true" />
          <span>{refreshing ? 'Memuat...' : 'Refresh'}</span>
        </button>
      </div>
    </header>
  );
}

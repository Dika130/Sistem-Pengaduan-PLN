import React from 'react';
import {
  LayoutDashboard,
  ClipboardList,
  History,
  RadioTower,
  FileBarChart2,
  Settings,
  Users,
  LogOut,
} from 'lucide-react';

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'aktif', label: 'Pengaduan Aktif', icon: ClipboardList, showBadge: true },
  { id: 'riwayat', label: 'Riwayat Pengaduan', icon: History },
  { id: 'gi', label: 'Gardu Induk (GI)', icon: RadioTower },
  { id: 'laporan', label: 'Laporan Rekap', icon: FileBarChart2, adminOnly: true },
  { id: 'sla', label: 'Pengaturan SLA', icon: Settings, adminOnly: true },
  { id: 'users', label: 'Kelola Pengguna', icon: Users, adminOnly: true },
];

export default function Sidebar({
  activePage,
  onNavigate,
  activeCount,
  user,
  onLogout,
  mobileOpen,
  onCloseMobile,
}) {
  const visibleItems = NAV_ITEMS.filter(
    (item) => !item.adminOnly || user?.role === 'admin'
  );

  return (
    <aside className={`sidebar ${mobileOpen ? 'open' : ''}`} aria-label="Navigasi Utama">
      <div className="brand brand-stacked">
        <div className="brand-logo-wrap">
          <img src="/logo-pln-horizontal.png" alt="Logo PT PLN (Persero)" />
        </div>
        <div className="brand-meta">
          <div className="brand-title">UPT Bogor</div>
          <div className="brand-sub">Pengaduan Gangguan Jaringan</div>
        </div>
      </div>

      <nav className="nav-list">
        {visibleItems.map((item) => {
          const Icon = item.icon;
          const isActive = activePage === item.id;
          return (
            <button
              key={item.id}
              type="button"
              className={`nav-item ${isActive ? 'active' : ''}`}
              aria-current={isActive ? 'page' : undefined}
              onClick={() => {
                onNavigate(item.id);
                onCloseMobile();
              }}
            >
              <Icon size={18} aria-hidden="true" />
              <span>{item.label}</span>
              {item.showBadge && activeCount > 0 && (
                <span className="nav-badge" aria-label={`${activeCount} pengaduan aktif`}>
                  {activeCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="sidebar-footer">
        <div className="sidebar-user">
          <div className="sidebar-user-name">{user?.nama}</div>
          <div className="sidebar-user-role">
            {user?.role === 'admin' ? 'Admin' : 'Teknisi'} · @{user?.username}
          </div>
        </div>
        <button type="button" className="logout-btn" onClick={onLogout}>
          <LogOut size={15} aria-hidden="true" />
          Keluar
        </button>
      </div>
    </aside>
  );
}

import React, { useCallback, useEffect, useState } from 'react';
import Sidebar from './components/Sidebar';
import Topbar from './components/Topbar';
import KpiCards from './components/KpiCards';
import DashboardCharts from './components/DashboardCharts';
import ComplaintTable from './components/ComplaintTable';
import NotificationPanel from './components/NotificationPanel';
import ChecklistModal from './components/ChecklistModal';
import DetailModal from './components/DetailModal';
import LoginPage from './pages/LoginPage';
import GarduIndukPage from './pages/GarduIndukPage';
import ReportsPage from './pages/ReportsPage';
import SlaSettingsPage from './pages/SlaSettingsPage';
import UsersPage from './pages/UsersPage';
import { api, getAuthToken, setAuthToken } from './lib/api';
import { isRealtimeAvailable, supabaseClient } from './lib/supabase';

const EMPTY_SUMMARY = {
  stats: {
    total: 0,
    baru: 0,
    belum_selesai: 0,
    dalam_pemeriksaan: 0,
    selesai: 0,
    melewati_sla: 0,
    persentase_selesai: 0,
  },
  charts: {
    trend_periode: [],
    by_gardu_induk: [],
  },
  mode: 'supabase',
};

export default function App() {
  const [user, setUser] = useState(null);
  const [checkingAuth, setCheckingAuth] = useState(true);

  const [activePage, setActivePage] = useState('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [statusFilter, setStatusFilter] = useState('Semua');
  const [giFilter, setGiFilter] = useState('Semua');
  const [refreshing, setRefreshing] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  const [summary, setSummary] = useState(EMPTY_SUMMARY);
  const [activeItems, setActiveItems] = useState([]);
  const [allItems, setAllItems] = useState([]);
  const [garduInduk, setGarduInduk] = useState([]);
  const [notifications, setNotifications] = useState([]);

  const [checklistTarget, setChecklistTarget] = useState(null);
  const [selectedDetail, setSelectedDetail] = useState(null);
  const [toast, setToast] = useState('');

  const showToast = useCallback((msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3500);
  }, []);

  useEffect(() => {
    async function verifySession() {
      const token = getAuthToken();
      if (!token) {
        setCheckingAuth(false);
        return;
      }
      try {
        const res = await api.getMe();
        setUser(res.user);
      } catch {
        setAuthToken('');
        setUser(null);
      } finally {
        setCheckingAuth(false);
      }
    }
    verifySession();
  }, []);

  const loadAll = useCallback(async () => {
    if (!user) return;
    try {
      const [sumRes, activeRes, allRes, giRes, notifRes] = await Promise.all([
        api.getDashboardSummary(),
        api.getPengaduan({
          activeOnly: 'true',
          status: statusFilter,
          giId: giFilter,
        }),
        api.getPengaduan({
          status: statusFilter,
          giId: giFilter,
        }),
        api.getGarduInduk(),
        api.getNotifikasi(),
      ]);
      setSummary(sumRes);
      setActiveItems(activeRes.data || []);
      setAllItems(allRes.data || []);
      setGarduInduk(giRes.data || []);
      setNotifications(notifRes.data || []);
    } catch (err) {
      showToast(`Gagal terhubung ke backend: ${err.message}`);
    }
  }, [user, statusFilter, giFilter, showToast]);

  useEffect(() => {
    if (!user) return undefined;
    loadAll();
    const timer = setInterval(() => {
      loadAll();
    }, 5000);
    return () => clearInterval(timer);
  }, [user, loadAll]);

  useEffect(() => {
    if (!user || !isRealtimeAvailable || !supabaseClient) return undefined;

    const channel = supabaseClient
      .channel('pln-upt-bogor-realtime')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'pengaduan' },
        () => {
          loadAll();
        }
      )
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'notifikasi' },
        () => {
          loadAll();
        }
      )
      .subscribe();

    return () => {
      supabaseClient.removeChannel(channel);
    };
  }, [user, loadAll]);

  async function handleManualRefresh() {
    setRefreshing(true);
    try {
      await loadAll();
      setRefreshKey((k) => k + 1);
      showToast('Data berhasil diperbarui.');
    } finally {
      setTimeout(() => setRefreshing(false), 300);
    }
  }

  function handleLoginSuccess(token, loggedInUser) {
    setAuthToken(token);
    setUser(loggedInUser);
    setActivePage('dashboard');
  }

  function handleLogout() {
    setAuthToken('');
    setUser(null);
    setActivePage('dashboard');
  }

  if (checkingAuth) {
    return (
      <main className="login-page">
        <div style={{ color: '#fff', fontWeight: 600 }}>Memuat sesi...</div>
      </main>
    );
  }

  if (!user) {
    return <LoginPage onSuccess={handleLoginSuccess} />;
  }

  const isAdmin = user.role === 'admin';

  async function handleOpenDetail(id) {
    try {
      const res = await api.getPengaduanDetail(id);
      setSelectedDetail(res.data);
    } catch (err) {
      showToast(err.message);
    }
  }

  async function handleConfirmChecklist(id, payload) {
    await api.submitPenanganan(id, payload);
    showToast('Checklist selesai dikonfirmasi dan disimpan ke database.');
    await loadAll();
  }

  async function handleUpdateStatus(id, payload) {
    await api.updateStatus(id, payload);
    showToast(`Status diperbarui menjadi ${payload.status}.`);
    await Promise.all([loadAll(), handleOpenDetail(id)]);
  }

  async function handleAddPenanganan(id, payload) {
    await api.submitPenanganan(id, payload);
    showToast(
      payload.mark_complete
        ? 'Pengaduan selesai ditangani.'
        : 'Catatan pemeriksaan & penanganan disimpan.'
    );
    await Promise.all([loadAll(), handleOpenDetail(id)]);
  }

  async function handleDeletePengaduan(id, ticketNumber) {
    try {
      await api.deletePengaduan(id);
      showToast(`Pengaduan ${ticketNumber} berhasil dihapus.`);
      await loadAll();
    } catch (err) {
      showToast(err.message);
    }
  }

  async function handleMarkAllRead() {
    await api.markAllNotifRead();
    await loadAll();
  }

  async function handleCreateGi(payload) {
    await api.createGarduInduk(payload);
    showToast('Gardu Induk baru ditambahkan.');
    await loadAll();
  }

  async function handleDeleteGi(id) {
    await api.deleteGarduInduk(id);
    showToast('Gardu Induk dihapus.');
    await loadAll();
  }

  return (
    <div className="app-shell">
      <Sidebar
        activePage={activePage}
        onNavigate={(page) => {
          setActivePage(page);
          setStatusFilter('Semua');
        }}
        activeCount={summary.stats.belum_selesai}
        user={user}
        onLogout={handleLogout}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="main-area">
        <Topbar
          activePage={activePage}
          refreshing={refreshing}
          onRefresh={handleManualRefresh}
          onToggleMobile={() => setMobileMenuOpen((v) => !v)}
        />

        <main className="content">
          {activePage === 'dashboard' && (
            <>
              <KpiCards stats={summary.stats} />
              <DashboardCharts charts={summary.charts} />
              <div className="bottom-grid">
                <ComplaintTable
                  title="Pengaduan Aktif & Checklist Penyelesaian"
                  items={activeItems}
                  garduIndukList={garduInduk}
                  statusFilter={statusFilter}
                  onStatusFilterChange={setStatusFilter}
                  giFilter={giFilter}
                  onGiFilterChange={setGiFilter}
                  showChecklist
                  showSearch
                  onCheckComplete={(item) => setChecklistTarget(item)}
                  onOpenDetail={handleOpenDetail}
                />
                <NotificationPanel
                  notifications={notifications}
                  onMarkAllRead={handleMarkAllRead}
                  onSelectPengaduan={handleOpenDetail}
                />
              </div>
            </>
          )}

          {activePage === 'aktif' && (
            <ComplaintTable
              title="Daftar Pengaduan Aktif (Belum Selesai)"
              items={activeItems}
              garduIndukList={garduInduk}
              statusFilter={statusFilter}
              onStatusFilterChange={setStatusFilter}
              giFilter={giFilter}
              onGiFilterChange={setGiFilter}
              showChecklist
              showSearch
              onCheckComplete={(item) => setChecklistTarget(item)}
              onOpenDetail={handleOpenDetail}
            />
          )}

          {activePage === 'riwayat' && (
            <ComplaintTable
              title="Riwayat Seluruh Pengaduan"
              items={allItems}
              garduIndukList={garduInduk}
              statusFilter={statusFilter}
              onStatusFilterChange={setStatusFilter}
              giFilter={giFilter}
              onGiFilterChange={setGiFilter}
              showChecklist={false}
              showSearch
              canDelete={isAdmin}
              onDelete={handleDeletePengaduan}
              onOpenDetail={handleOpenDetail}
            />
          )}

          {activePage === 'gi' && (
            <GarduIndukPage
              garduIndukList={garduInduk}
              isAdmin={isAdmin}
              onCreate={handleCreateGi}
              onDelete={handleDeleteGi}
            />
          )}

          {activePage === 'laporan' && isAdmin && (
            <ReportsPage
              garduIndukList={garduInduk}
              isAdmin={isAdmin}
              refreshKey={refreshKey}
              onDeletePengaduan={handleDeletePengaduan}
            />
          )}

          {activePage === 'sla' && isAdmin && <SlaSettingsPage onNotify={showToast} />}

          {activePage === 'users' && isAdmin && (
            <UsersPage
              currentUser={user}
              refreshKey={refreshKey}
              onCurrentUserUpdated={(updated) => setUser((prev) => ({ ...prev, ...updated }))}
              onNotify={showToast}
            />
          )}
        </main>
      </div>

      <ChecklistModal
        item={checklistTarget}
        actorName={user.nama}
        onClose={() => setChecklistTarget(null)}
        onConfirm={handleConfirmChecklist}
      />

      <DetailModal
        detail={selectedDetail}
        actorName={user.nama}
        onClose={() => setSelectedDetail(null)}
        onUpdateStatus={handleUpdateStatus}
        onAddPenanganan={handleAddPenanganan}
      />

      {toast && (
        <div className="toast-banner" role="status" aria-live="polite">
          {toast}
        </div>
      )}
    </div>
  );
}

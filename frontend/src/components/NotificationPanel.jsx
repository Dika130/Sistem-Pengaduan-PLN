import React from 'react';
import { AlertTriangle, Info, Clock3, CheckCircle2 } from 'lucide-react';
import { formatWib } from '../lib/format';

function NotifIcon({ type }) {
  if (type === 'melewati_sla') return <AlertTriangle size={17} style={{ flexShrink: 0, marginTop: 2 }} />;
  if (type === 'penyelesaian') return <CheckCircle2 size={17} style={{ flexShrink: 0, marginTop: 2 }} />;
  if (type === 'pengaduan_baru') return <Info size={17} style={{ flexShrink: 0, marginTop: 2 }} />;
  return <Clock3 size={17} style={{ flexShrink: 0, marginTop: 2 }} />;
}

export default function NotificationPanel({ notifications, onMarkAllRead, onSelectPengaduan }) {
  const unread = notifications.filter((n) => !n.is_read).length;

  return (
    <aside className="card" aria-label="Notifikasi Terbaru">
      <div className="card-header">
        <h2 className="card-title">Notifikasi Terbaru</h2>
        {unread > 0 && (
          <button type="button" className="btn btn-outline btn-sm" onClick={onMarkAllRead}>
            Tandai Dibaca
          </button>
        )}
      </div>

      <div className="notif-list">
        {notifications.length === 0 ? (
          <div style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
            Belum ada notifikasi.
          </div>
        ) : (
          notifications.slice(0, 6).map((n) => (
            <div
              key={n.id}
              className={`notif-card ${n.jenis_notifikasi}`}
              style={{
                opacity: n.is_read ? 0.68 : 1,
                cursor: n.pengaduan_id ? 'pointer' : 'default',
              }}
              onClick={() => n.pengaduan_id && onSelectPengaduan(n.pengaduan_id)}
            >
              <NotifIcon type={n.jenis_notifikasi} />
              <div>
                <div style={{ fontWeight: 700 }}>{n.judul}</div>
                <div>{n.pesan}</div>
                <div className="notif-meta">{formatWib(n.created_at)}</div>
              </div>
            </div>
          ))
        )}
      </div>
    </aside>
  );
}

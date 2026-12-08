import React from 'react';
import {
  Files,
  FilePlus2,
  Clock3,
  SearchCheck,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';

export default function KpiCards({ stats }) {
  const cards = [
    {
      label: 'Total Pengaduan',
      value: stats.total,
      icon: Files,
      iconBg: '#f1f5f9',
      iconColor: '#334155',
    },
    {
      label: 'Pengaduan Baru',
      value: stats.baru,
      icon: FilePlus2,
      iconBg: '#e0f2fe',
      iconColor: '#0284c7',
    },
    {
      label: 'Belum Selesai',
      value: stats.belum_selesai,
      icon: Clock3,
      iconBg: '#fef3c7',
      iconColor: '#d97706',
    },
    {
      label: 'Dalam Pemeriksaan',
      value: stats.dalam_pemeriksaan,
      icon: SearchCheck,
      iconBg: '#e0e7ff',
      iconColor: '#4f46e5',
    },
    {
      label: 'Selesai',
      value: stats.selesai,
      sub: `${stats.persentase_selesai}% terselesaikan`,
      icon: CheckCircle2,
      iconBg: '#dcfce7',
      iconColor: '#16a34a',
    },
    {
      label: 'Melewati SLA',
      value: stats.melewati_sla,
      alert: stats.melewati_sla > 0,
      icon: AlertTriangle,
      iconBg: '#fee2e2',
      iconColor: '#dc2626',
    },
  ];

  return (
    <section className="kpi-grid" aria-label="Statistik Pengaduan">
      {cards.map((c) => {
        const Icon = c.icon;
        return (
          <article key={c.label} className={`kpi-card ${c.alert ? 'alert' : ''}`}>
            <div className="kpi-top">
              <span className="kpi-label">{c.label}</span>
              <span
                className="kpi-icon"
                style={{ backgroundColor: c.iconBg, color: c.iconColor }}
                aria-hidden="true"
              >
                <Icon size={17} />
              </span>
            </div>
            <div className="kpi-value">{c.value}</div>
            {c.sub && <div className="kpi-sub">● {c.sub}</div>}
          </article>
        );
      })}
    </section>
  );
}

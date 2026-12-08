import React from 'react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  PointElement,
  LineElement,
  Filler,
  Tooltip,
  Legend,
} from 'chart.js';
import { Bar } from 'react-chartjs-2';

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  PointElement,
  LineElement,
  Filler,
  Tooltip,
  Legend
);

export default function DashboardCharts({ charts }) {
  const trendLabels = charts.trend_periode.map((m) => m.label);
  const trendData = {
    labels: trendLabels,
    datasets: [
      {
        label: 'Total Pengaduan',
        data: charts.trend_periode.map((m) => m.total),
        backgroundColor: 'rgba(0, 174, 239, 0.85)',
        borderRadius: 6,
        maxBarThickness: 36,
      },
      {
        label: 'Selesai',
        data: charts.trend_periode.map((m) => m.selesai),
        backgroundColor: 'rgba(11, 59, 104, 0.85)',
        borderRadius: 6,
        maxBarThickness: 36,
      },
    ],
  };

  const trendOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { position: 'top', align: 'end' },
    },
    scales: {
      y: { beginAtZero: true, ticks: { precision: 0 } },
      x: { grid: { display: false } },
    },
  };

  const giData = {
    labels: charts.by_gardu_induk.map((g) => g.nama_gi),
    datasets: [
      {
        label: 'Jumlah Pengaduan',
        data: charts.by_gardu_induk.map((g) => g.total),
        backgroundColor: ['#00AEEF', '#0284C7', '#005B9F', '#0B3B68', '#1E40AF'],
        borderRadius: 6,
        barThickness: 18,
      },
    ],
  };

  const giOptions = {
    indexAxis: 'y',
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
    },
    scales: {
      x: { beginAtZero: true, ticks: { precision: 0 } },
      y: { grid: { display: false } },
    },
  };

  return (
    <section className="charts-grid" aria-label="Grafik Analitik Pengaduan">
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Tren Pengaduan per Periode</h2>
        </div>
        <div className="chart-wrap">
          <Bar data={trendData} options={trendOptions} />
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Pengaduan per Gardu Induk (GI)</h2>
        </div>
        <div className="chart-wrap">
          <Bar data={giData} options={giOptions} />
        </div>
      </div>
    </section>
  );
}

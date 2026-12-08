import React, { useEffect, useState } from 'react';
import { Save } from 'lucide-react';
import { api } from '../lib/api';

export default function SlaSettingsPage({ onNotify }) {
  const [defaultHours, setDefaultHours] = useState(24);
  const [warningHours, setWarningHours] = useState(4);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api.getSla().then((res) => {
      if (res.data) {
        setDefaultHours(res.data.default_sla_hours);
        setWarningHours(res.data.warning_before_hours);
      }
    });
  }, []);

  async function handleSave(e) {
    e.preventDefault();
    setSaving(true);
    try {
      await api.updateSla({
        default_sla_hours: Number(defaultHours),
        warning_before_hours: Number(warningHours),
      });
      onNotify('Pengaturan SLA berhasil diperbarui.');
    } catch (err) {
      onNotify(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="card" style={{ maxWidth: 560 }}>
      <div className="card-header">
        <h2 className="card-title">Pengaturan Batas Waktu (SLA)</h2>
      </div>
      <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div className="field">
          <label htmlFor="sla-hours">Batas Waktu Penyelesaian Default (Jam)</label>
          <input
            id="sla-hours"
            type="number"
            min={1}
            max={720}
            required
            className="text-input"
            value={defaultHours}
            onChange={(e) => setDefaultHours(e.target.value)}
          />
        </div>
        <div className="field">
          <label htmlFor="warn-hours">Peringatan Sebelum SLA Berakhir (Jam)</label>
          <input
            id="warn-hours"
            type="number"
            min={0}
            max={168}
            required
            className="text-input"
            value={warningHours}
            onChange={(e) => setWarningHours(e.target.value)}
          />
        </div>
        <div>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            <Save size={15} />
            {saving ? 'Menyimpan...' : 'Simpan Pengaturan SLA'}
          </button>
        </div>
      </form>
    </section>
  );
}

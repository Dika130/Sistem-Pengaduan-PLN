import React, { useEffect, useRef, useState } from 'react';
import { X, Send } from 'lucide-react';

export default function NewTicketModal({ open, garduIndukList, onClose, onSubmit }) {
  const dialogRef = useRef(null);
  const [form, setForm] = useState({
    nama_pelapor: '',
    unit_pelapor: 'Operasi GI',
    nama_gi: 'GI Cibinong',
    jenis_gangguan: 'Koneksi Terputus',
    kontak: '',
    deskripsi: '',
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open) {
      setError('');
      if (garduIndukList.length > 0) {
        setForm((prev) => ({ ...prev, nama_gi: prev.nama_gi || garduIndukList[0].nama_gi }));
      }
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [open, garduIndukList]);

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      await onSubmit({
        ...form,
        google_form_response_id: `sim-gform-${Date.now()}`,
        waktu_kejadian: new Date().toISOString(),
      });
      setForm({
        nama_pelapor: '',
        unit_pelapor: 'Operasi GI',
        nama_gi: garduIndukList[0]?.nama_gi || 'GI Cibinong',
        jenis_gangguan: 'Koneksi Terputus',
        kontak: '',
        deskripsi: '',
      });
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <dialog
      ref={dialogRef}
      className="app-dialog"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === dialogRef.current) onClose();
      }}
    >
      <form onSubmit={handleSubmit}>
        <div className="dialog-head">
          <h3>Simulasi Pengaduan dari Google Form</h3>
          <button type="button" className="icon-btn" aria-label="Tutup dialog" onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        <div className="dialog-body">
          <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
            Form ini mengirim request langsung ke endpoint <code>POST /api/webhook/gform</code>{' '}
            persis seperti Google Apps Script.
          </p>

          {error && (
            <div className="notif-card melewati_sla" role="alert">
              {error}
            </div>
          )}

          <div className="form-grid">
            <div className="field">
              <label htmlFor="sim-nama">Nama Pelapor *</label>
              <input
                id="sim-nama"
                className="text-input"
                required
                minLength={2}
                placeholder="Nama pelapor..."
                value={form.nama_pelapor}
                onChange={(e) => setForm({ ...form, nama_pelapor: e.target.value })}
              />
            </div>

            <div className="field">
              <label htmlFor="sim-unit">Unit / Lokasi Kerja *</label>
              <input
                id="sim-unit"
                className="text-input"
                required
                value={form.unit_pelapor}
                onChange={(e) => setForm({ ...form, unit_pelapor: e.target.value })}
              />
            </div>

            <div className="field">
              <label htmlFor="sim-gi">Gardu Induk (GI) *</label>
              <select
                id="sim-gi"
                className="select-input"
                value={form.nama_gi}
                onChange={(e) => setForm({ ...form, nama_gi: e.target.value })}
              >
                {garduIndukList.map((gi) => (
                  <option key={gi.id} value={gi.nama_gi}>
                    {gi.nama_gi}
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <label htmlFor="sim-jenis">Jenis Gangguan *</label>
              <select
                id="sim-jenis"
                className="select-input"
                value={form.jenis_gangguan}
                onChange={(e) => setForm({ ...form, jenis_gangguan: e.target.value })}
              >
                <option value="Koneksi Terputus">Koneksi Terputus</option>
                <option value="Intermiten">Intermiten</option>
                <option value="VPN Putus">VPN Putus</option>
                <option value="Lambat / Latency Tinggi">Lambat / Latency Tinggi</option>
                <option value="Perangkat Router / Switch">Perangkat Router / Switch</option>
              </select>
            </div>

            <div className="field full">
              <label htmlFor="sim-kontak">Kontak Pelapor (HP / Ext) *</label>
              <input
                id="sim-kontak"
                className="text-input"
                required
                minLength={5}
                placeholder="0812-xxxx-xxxx"
                value={form.kontak}
                onChange={(e) => setForm({ ...form, kontak: e.target.value })}
              />
            </div>

            <div className="field full">
              <label htmlFor="sim-desc">Deskripsi / Kronologi Gangguan *</label>
              <textarea
                id="sim-desc"
                className="textarea-input"
                required
                minLength={5}
                placeholder="Jelaskan kondisi gangguan jaringan yang terjadi..."
                value={form.deskripsi}
                onChange={(e) => setForm({ ...form, deskripsi: e.target.value })}
              />
            </div>
          </div>
        </div>

        <div className="dialog-foot">
          <button type="button" className="btn btn-outline" onClick={onClose}>
            Batal
          </button>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            <Send size={15} />
            {saving ? 'Mengirim...' : 'Kirim ke Webhook'}
          </button>
        </div>
      </form>
    </dialog>
  );
}

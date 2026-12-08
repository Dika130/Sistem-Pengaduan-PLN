import React, { useEffect, useRef, useState } from 'react';
import { X, CheckCircle2 } from 'lucide-react';

export default function ChecklistModal({ item, actorName, onClose, onConfirm }) {
  const dialogRef = useRef(null);
  const [tindakan, setTindakan] = useState('');
  const [pengujian, setPengujian] = useState('');
  const [penyebab, setPenyebab] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (item) {
      setTindakan('');
      setPengujian('');
      setPenyebab('');
      setError('');
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [item]);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!item) return;
    setSaving(true);
    setError('');
    try {
      await onConfirm(item.id, {
        teknisi_nama: actorName,
        dugaan_penyebab: penyebab,
        tindakan_penanganan: tindakan,
        hasil_pengujian_ulang: pengujian,
        mark_complete: true,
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
      {item && (
        <form onSubmit={handleSubmit}>
          <div className="dialog-head">
            <h3>Konfirmasi Checklist Selesai — {item.ticket_number}</h3>
            <button type="button" className="icon-btn" aria-label="Tutup dialog" onClick={onClose}>
              <X size={16} />
            </button>
          </div>

          <div className="dialog-body">
            <div className="info-grid">
              <div>
                <div className="info-label">Gardu Induk</div>
                <strong>{item.nama_gi}</strong>
              </div>
              <div>
                <div className="info-label">Jenis Gangguan</div>
                <strong>{item.jenis_gangguan}</strong>
              </div>
            </div>

            {error && (
              <div className="notif-card melewati_sla" role="alert">
                {error}
              </div>
            )}

            <div className="field">
              <label htmlFor="chk-penyebab">Dugaan Penyebab Gangguan (Opsional)</label>
              <input
                id="chk-penyebab"
                className="text-input"
                placeholder="Contoh: Patch cord FO konektor longgar / gateway ISP terputus"
                value={penyebab}
                onChange={(e) => setPenyebab(e.target.value)}
              />
            </div>

            <div className="field">
              <label htmlFor="chk-tindakan">Tindakan Penanganan (Opsional)</label>
              <textarea
                id="chk-tindakan"
                className="textarea-input"
                placeholder="Jelaskan langkah perbaikan yang telah dilakukan..."
                value={tindakan}
                onChange={(e) => setTindakan(e.target.value)}
              />
            </div>

            <div className="field">
              <label htmlFor="chk-uji">Hasil Pengujian Ulang (Opsional)</label>
              <textarea
                id="chk-uji"
                className="textarea-input"
                placeholder="Contoh: Uji ping 12ms, packet loss 0%, akses aplikasi UPT normal."
                value={pengujian}
                onChange={(e) => setPengujian(e.target.value)}
              />
            </div>
          </div>

          <div className="dialog-foot">
            <button type="button" className="btn btn-outline" onClick={onClose}>
              Batal
            </button>
            <button type="submit" className="btn btn-success" disabled={saving}>
              <CheckCircle2 size={16} />
              {saving ? 'Menyimpan...' : 'Konfirmasi Selesai'}
            </button>
          </div>
        </form>
      )}
    </dialog>
  );
}

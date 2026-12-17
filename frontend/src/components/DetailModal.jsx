import React, { useEffect, useRef, useState } from 'react';
import { X, Save } from 'lucide-react';
import { formatWib, statusBadgeClass, formatSlaRemaining } from '../lib/format';

const STATUS_OPTIONS = [
  'Baru',
  'Menunggu Pemeriksaan',
  'Dalam Pemeriksaan',
  'Dalam Penanganan',
];

export default function DetailModal({
  detail,
  actorName,
  onClose,
  onUpdateStatus,
  onAddPenanganan,
}) {
  const dialogRef = useRef(null);
  const [status, setStatus] = useState('Dalam Pemeriksaan');
  const [statusNote, setStatusNote] = useState('');
  const [hasilPeriksa, setHasilPeriksa] = useState('');
  const [penyebab, setPenyebab] = useState('');
  const [tindakan, setTindakan] = useState('');
  const [pengujian, setPengujian] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (detail) {
      setStatus(
        detail.status === 'Selesai' || detail.status === 'Ditolak'
          ? 'Dalam Penanganan'
          : detail.status
      );
      setStatusNote('');
      setHasilPeriksa('');
      setPenyebab('');
      setTindakan('');
      setPengujian('');
      setError('');
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [detail]);

  async function handleStatusSave(e) {
    e.preventDefault();
    if (!detail) return;
    setSaving(true);
    setError('');
    try {
      await onUpdateStatus(detail.id, { status, keterangan: statusNote });
      setStatusNote('');
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handlePenangananSubmit(e) {
    e.preventDefault();
    if (!detail) return;
    setSaving(true);
    setError('');
    try {
      await onAddPenanganan(detail.id, {
        teknisi_nama: actorName,
        status,
        hasil_pemeriksaan: hasilPeriksa,
        dugaan_penyebab: penyebab,
        tindakan_penanganan: tindakan,
        hasil_pengujian_ulang: pengujian,
        mark_complete: false,
      });
      setHasilPeriksa('');
      setPenyebab('');
      setTindakan('');
      setPengujian('');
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
      style={{ width: 'min(740px, calc(100vw - 32px))' }}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === dialogRef.current) onClose();
      }}
    >
      {detail && (
        <>
          <div className="dialog-head">
            <div>
              <h3>Detail Pengaduan — {detail.ticket_number}</h3>
              <div className="badge-group" style={{ marginTop: 6 }}>
                <span className={statusBadgeClass(detail.status)}>{detail.status}</span>
                {detail.is_overdue && <span className="badge badge-sla">Melewati SLA</span>}
                {!detail.is_overdue &&
                  detail.status !== 'Selesai' &&
                  detail.status !== 'Ditolak' &&
                  formatSlaRemaining(detail.sla_remaining_ms) && (
                    <span className="badge badge-sla-ok">
                      {formatSlaRemaining(detail.sla_remaining_ms)}
                    </span>
                  )}
              </div>
            </div>
            <button type="button" className="icon-btn" aria-label="Tutup dialog" onClick={onClose}>
              <X size={16} />
            </button>
          </div>

          <div className="dialog-body">
            {error && (
              <div className="notif-card melewati_sla" role="alert">
                {error}
              </div>
            )}

            <div className="info-grid">
              <div>
                <div className="info-label">Nama Pelapor</div>
                <strong>{detail.nama_pelapor}</strong>
              </div>
              <div>
                <div className="info-label">Kontak Pelapor</div>
                <strong>{detail.kontak}</strong>
              </div>
              <div>
                <div className="info-label">Gardu Induk (GI)</div>
                <strong>{detail.nama_gi}</strong>
              </div>
              <div>
                <div className="info-label">Jenis Gangguan</div>
                <strong>{detail.jenis_gangguan}</strong>
              </div>
              <div>
                <div className="info-label">Waktu Kejadian</div>
                <span>{formatWib(detail.waktu_kejadian)}</span>
              </div>
              <div>
                <div className="info-label">Batas Waktu (SLA)</div>
                <span>{formatWib(detail.sla_deadline)}</span>
              </div>
              {(detail.teknisi_penanggung_jawab || detail.penanganan?.[0]?.teknisi_nama) && (
                <div style={{ gridColumn: '1 / -1' }}>
                  <div className="info-label">
                    {detail.status === 'Selesai'
                      ? 'Diselesaikan oleh Teknisi'
                      : 'Teknisi Penanggung Jawab'}
                  </div>
                  <strong>
                    {detail.teknisi_penanggung_jawab || detail.penanganan?.[0]?.teknisi_nama}
                  </strong>
                </div>
              )}
              <div style={{ gridColumn: '1 / -1' }}>
                <div className="info-label">Kronologi / Deskripsi Gangguan</div>
                <p style={{ margin: '4px 0 0' }}>{detail.deskripsi}</p>
              </div>
            </div>

            {detail.status !== 'Selesai' && detail.status !== 'Ditolak' && (
              <>
                <form onSubmit={handleStatusSave} className="card" style={{ padding: 14 }}>
                  <h4 style={{ margin: '0 0 10px', fontSize: '0.9rem' }}>Perbarui Status Proses</h4>
                  <div className="form-grid">
                    <div className="field">
                      <label htmlFor="det-status">Status</label>
                      <select
                        id="det-status"
                        className="select-input"
                        value={status}
                        onChange={(e) => setStatus(e.target.value)}
                      >
                        {STATUS_OPTIONS.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="field">
                      <label htmlFor="det-note">Keterangan Singkat</label>
                      <input
                        id="det-note"
                        className="text-input"
                        placeholder="Catatan perubahan status..."
                        value={statusNote}
                        onChange={(e) => setStatusNote(e.target.value)}
                      />
                    </div>
                  </div>
                  <div style={{ marginTop: 10, display: 'flex', justifyContent: 'flex-end' }}>
                    <button type="submit" className="btn btn-outline btn-sm" disabled={saving}>
                      Simpan Status
                    </button>
                  </div>
                </form>

                <form onSubmit={handlePenangananSubmit} className="card" style={{ padding: 14 }}>
                  <h4 style={{ margin: '0 0 10px', fontSize: '0.9rem' }}>
                    Catat Pemeriksaan & Penanganan Teknisi ({actorName})
                  </h4>
                  <div className="form-grid">
                    <div className="field">
                      <label htmlFor="pen-periksa">Hasil Pemeriksaan</label>
                      <textarea
                        id="pen-periksa"
                        className="textarea-input"
                        placeholder="Hasil pengecekan perangkat/link..."
                        value={hasilPeriksa}
                        onChange={(e) => setHasilPeriksa(e.target.value)}
                      />
                    </div>
                    <div className="field">
                      <label htmlFor="pen-sebab">Dugaan Penyebab</label>
                      <textarea
                        id="pen-sebab"
                        className="textarea-input"
                        placeholder="Dugaan akar permasalahan..."
                        value={penyebab}
                        onChange={(e) => setPenyebab(e.target.value)}
                      />
                    </div>
                    <div className="field">
                      <label htmlFor="pen-tindakan">Tindakan Penanganan (Opsional)</label>
                      <textarea
                        id="pen-tindakan"
                        className="textarea-input"
                        placeholder="Tindakan yang dilakukan sesuai prosedur..."
                        value={tindakan}
                        onChange={(e) => setTindakan(e.target.value)}
                      />
                    </div>
                    <div className="field">
                      <label htmlFor="pen-uji">Hasil Pengujian Ulang (Opsional)</label>
                      <textarea
                        id="pen-uji"
                        className="textarea-input"
                        placeholder="Hasil uji koneksi/ping setelah perbaikan..."
                        value={pengujian}
                        onChange={(e) => setPengujian(e.target.value)}
                      />
                    </div>
                  </div>
                  <div
                    style={{
                      marginTop: 10,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'flex-end',
                    }}
                  >
                    <button type="submit" className="btn btn-primary btn-sm" disabled={saving}>
                      <Save size={15} />
                      Simpan Penanganan
                    </button>
                  </div>
                </form>
              </>
            )}

            <div>
              <h4 style={{ margin: '0 0 8px', fontSize: '0.9rem' }}>Catatan Penanganan</h4>
              {detail.penanganan?.length ? (
                <div className="timeline">
                  {detail.penanganan.map((p) => (
                    <div key={p.id} className="timeline-item">
                      <strong>{p.teknisi_nama}</strong> · {formatWib(p.waktu_penanganan)}
                      {p.hasil_pemeriksaan && <div>Pemeriksaan: {p.hasil_pemeriksaan}</div>}
                      <div>Tindakan: {p.tindakan_penanganan}</div>
                      <div>Pengujian Ulang: {p.hasil_pengujian_ulang}</div>
                    </div>
                  ))}
                </div>
              ) : (
                <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                  Belum ada catatan penanganan.
                </div>
              )}
            </div>

            <div>
              <h4 style={{ margin: '0 0 8px', fontSize: '0.9rem' }}>Riwayat Perubahan Status</h4>
              <div className="timeline">
                {(detail.riwayat_status || []).map((r) => (
                  <div key={r.id} className="timeline-item">
                    <strong>{r.status_baru}</strong> oleh {r.user_nama} · {formatWib(r.created_at)}
                    {r.keterangan && <div>{r.keterangan}</div>}
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="dialog-foot">
            <button type="button" className="btn btn-outline" onClick={onClose}>
              Tutup
            </button>
          </div>
        </>
      )}
    </dialog>
  );
}

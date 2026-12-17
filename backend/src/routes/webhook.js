const express = require('express');
const { z } = require('zod');
const { supabase, isSupabaseConfigured } = require('../config/supabase');
const { isEdgeBridgeConfigured, forwardGformToEdge } = require('../config/edgeBridge');
const demoStore = require('../data/demoStore');
const { verifyWebhookSecret } = require('../middleware/auth');
const { generateTicketNumber, computeSlaDeadline, newId } = require('../utils/ticket');

const router = express.Router();

const gformSchema = z.object({
  google_form_response_id: z.string().min(1).optional(),
  nama_pelapor: z.string().min(2, 'Nama pelapor wajib diisi'),
  unit_pelapor: z.string().min(1, 'Unit/lokasi kerja wajib diisi'),
  nama_gi: z.string().min(1, 'Gardu Induk (GI) wajib diisi'),
  jenis_gangguan: z.string().min(2, 'Jenis gangguan wajib diisi'),
  waktu_kejadian: z.string().optional(),
  deskripsi: z.string().min(5, 'Deskripsi/kronologi gangguan wajib diisi'),
  kontak: z.string().min(5, 'Kontak pelapor wajib diisi'),
  lampiran_url: z.string().optional().default(''),
});

/**
 * POST /api/webhook/gform
 * Menerima respons dari Google Apps Script (Google Form / Google Sheets).
 */
function isDashOnly(val) {
  const str = String(val ?? '').trim();
  if (!str) return false;
  return /^[-–—\s]+$/.test(str);
}

router.post('/gform', verifyWebhookSecret, async (req, res) => {
  try {
    const rawBody = req.body || {};
    const dashInvalid = [
      'nama_pelapor',
      'unit_pelapor',
      'nama_gi',
      'jenis_gangguan',
      'deskripsi',
      'kontak',
      'lampiran_url',
    ].filter((field) => isDashOnly(rawBody[field]));

    if (dashInvalid.length > 0) {
      return res.status(400).json({
        error: "Pengaduan ditolak: isian tidak boleh hanya berisi tanda strip ('-').",
        rejected: true,
        invalid_fields: dashInvalid,
      });
    }

    const parsed = gformSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: 'Data pengaduan tidak lengkap atau tidak valid.',
        details: parsed.error.flatten().fieldErrors,
      });
    }

    const payload = parsed.data;
    const responseId = payload.google_form_response_id || `gform-${Date.now()}`;
    const waktuKejadian = payload.waktu_kejadian
      ? new Date(payload.waktu_kejadian).toISOString()
      : new Date().toISOString();

    if (isEdgeBridgeConfigured) {
      const { status, data } = await forwardGformToEdge({
        ...payload,
        google_form_response_id: responseId,
        waktu_kejadian: waktuKejadian,
      });
      return res.status(status).json(data);
    }

    if (isSupabaseConfigured) {
      // 1. Cek duplikasi berdasarkan google_form_response_id
      const { data: existing } = await supabase
        .from('pengaduan')
        .select('id, ticket_number')
        .eq('google_form_response_id', responseId)
        .maybeSingle();

      if (existing) {
        return res.status(200).json({
          message: 'Pengaduan sudah tercatat sebelumnya (anti-duplikat).',
          duplicate: true,
          data: existing,
        });
      }

      // 2. Cari atau buat Gardu Induk
      let { data: giRow } = await supabase
        .from('gardu_induk')
        .select('id, nama_gi')
        .ilike('nama_gi', payload.nama_gi.trim())
        .maybeSingle();

      if (!giRow) {
        const { data: createdGi, error: giErr } = await supabase
          .from('gardu_induk')
          .insert({
            nama_gi: payload.nama_gi.trim(),
            lokasi: 'Wilayah UPT Bogor',
            keterangan: 'Ditambahkan otomatis dari Google Form',
          })
          .select('id, nama_gi')
          .single();
        if (giErr) throw giErr;
        giRow = createdGi;
      }

      // 3. Ambil SLA setting & hitung nomor tiket
      const { data: slaRow } = await supabase
        .from('sla_settings')
        .select('default_sla_hours')
        .eq('id', 1)
        .maybeSingle();
      const slaHours = slaRow?.default_sla_hours || 24;

      const { count } = await supabase
        .from('pengaduan')
        .select('*', { count: 'exact', head: true });
      const ticketNumber = generateTicketNumber((count || 0) + 1);
      const slaDeadline = computeSlaDeadline(new Date(), slaHours);

      // 4. Insert pengaduan
      const { data: inserted, error: insErr } = await supabase
        .from('pengaduan')
        .insert({
          ticket_number: ticketNumber,
          google_form_response_id: responseId,
          nama_pelapor: payload.nama_pelapor.trim(),
          unit_pelapor: payload.unit_pelapor.trim(),
          gardu_induk_id: giRow.id,
          jenis_gangguan: payload.jenis_gangguan.trim(),
          waktu_kejadian: waktuKejadian,
          deskripsi: payload.deskripsi.trim(),
          kontak: payload.kontak.trim(),
          lampiran_url: payload.lampiran_url || null,
          status: 'Baru',
          sla_deadline: slaDeadline,
        })
        .select('*, gardu_induk(id, nama_gi, lokasi)')
        .single();

      if (insErr) throw insErr;

      // 5. Catat riwayat status awal & notifikasi pengaduan baru
      await supabase.from('riwayat_status').insert({
        pengaduan_id: inserted.id,
        user_nama: 'Sistem (Google Form)',
        status_sebelumnya: null,
        status_baru: 'Baru',
        keterangan: 'Pengaduan baru masuk melalui integrasi Google Form.',
      });

      await supabase.from('notifikasi').insert({
        pengaduan_id: inserted.id,
        judul: 'Pengaduan Baru Masuk',
        pesan: `Pengaduan baru via Google Form - ${giRow.nama_gi} (${ticketNumber})`,
        jenis_notifikasi: 'pengaduan_baru',
      });

      return res.status(201).json({
        message: 'Pengaduan berhasil diterima dan disimpan ke Supabase.',
        data: { ...inserted, nama_gi: giRow.nama_gi },
      });
    }

    // Mode Demo (in-memory)
    const duplicate = demoStore.pengaduan.find(
      (p) => p.google_form_response_id === responseId
    );
    if (duplicate) {
      return res.status(200).json({
        message: 'Pengaduan sudah tercatat sebelumnya (anti-duplikat).',
        duplicate: true,
        data: demoStore.enrichPengaduan(duplicate),
      });
    }

    let gi = demoStore.garduInduk.find(
      (g) => g.nama_gi.toLowerCase() === payload.nama_gi.trim().toLowerCase()
    );
    if (!gi) {
      gi = {
        id: newId(),
        nama_gi: payload.nama_gi.trim(),
        lokasi: 'Wilayah UPT Bogor',
        keterangan: 'Ditambahkan otomatis dari Google Form',
        created_at: new Date().toISOString(),
      };
      demoStore.garduInduk.push(gi);
    }

    const ticketNumber = generateTicketNumber(demoStore.nextTicketSequence());
    const created = {
      id: newId(),
      ticket_number: ticketNumber,
      google_form_response_id: responseId,
      nama_pelapor: payload.nama_pelapor.trim(),
      unit_pelapor: payload.unit_pelapor.trim(),
      gardu_induk_id: gi.id,
      jenis_gangguan: payload.jenis_gangguan.trim(),
      waktu_kejadian: waktuKejadian,
      deskripsi: payload.deskripsi.trim(),
      kontak: payload.kontak.trim(),
      lampiran_url: payload.lampiran_url || '',
      status: 'Baru',
      sla_deadline: computeSlaDeadline(new Date(), demoStore.slaSettings.default_sla_hours),
      created_at: new Date().toISOString(),
      completed_at: null,
    };

    demoStore.pengaduan.unshift(created);
    demoStore.riwayatStatus.unshift({
      id: newId(),
      pengaduan_id: created.id,
      user_nama: 'Sistem (Google Form)',
      status_sebelumnya: null,
      status_baru: 'Baru',
      keterangan: 'Pengaduan baru masuk melalui integrasi Google Form.',
      created_at: new Date().toISOString(),
    });
    demoStore.pushNotifikasi({
      pengaduan_id: created.id,
      judul: 'Pengaduan Baru Masuk',
      pesan: `Pengaduan baru via Google Form - ${gi.nama_gi} (${ticketNumber})`,
      jenis_notifikasi: 'pengaduan_baru',
    });

    return res.status(201).json({
      message: 'Pengaduan berhasil diterima (Mode Demo).',
      data: demoStore.enrichPengaduan(created),
    });
  } catch (err) {
    console.error('[Webhook Error]', err);
    return res.status(500).json({ error: 'Gagal memproses pengaduan dari Google Form.' });
  }
});

module.exports = router;

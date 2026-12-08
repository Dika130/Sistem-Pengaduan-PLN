/**
 * Google Apps Script — Penghubung Google Form -> Backend Node.js -> Supabase
 * Sistem Pengaduan Gangguan Jaringan Internet PT PLN (Persero) UPT Bogor
 *
 * Cara Pasang:
 * 1. Buka Google Form pengaduan -> klik ikon titik tiga (⋮) -> Apps Script.
 * 2. Tempel seluruh kode ini ke Code.gs, lalu simpan.
 * 3. Masuk ke Project Settings -> Script Properties, tambahkan:
 *    - WEBHOOK_URL    : https://DOMAIN-BACKEND-KAMU/api/webhook/gform
 *    - WEBHOOK_SECRET : pln-upt-bogor-webhook-secret-2026 (samakan dengan backend/.env)
 * 4. Buka menu Triggers (ikon jam) -> Add Trigger:
 *    - Function: onFormSubmit
 *    - Event source: From form
 *    - Event type: On form submit
 */

function onFormSubmit(e) {
  const props = PropertiesService.getScriptProperties();
  const webhookUrl = props.getProperty('WEBHOOK_URL');
  const webhookSecret = props.getProperty('WEBHOOK_SECRET') || 'pln-upt-bogor-webhook-secret-2026';

  if (!webhookUrl) {
    Logger.log('ERROR: WEBHOOK_URL belum diatur di Script Properties.');
    return;
  }

  const formResponse = e.response;
  const itemResponses = formResponse.getItemResponses();

  const payload = {
    google_form_response_id: formResponse.getId(),
    nama_pelapor: '',
    unit_pelapor: '',
    nama_gi: '',
    jenis_gangguan: '',
    waktu_kejadian: formResponse.getTimestamp().toISOString(),
    deskripsi: '',
    kontak: '',
    lampiran_url: '',
  };

  // Sesuaikan judul pertanyaan dengan yang ada di Google Form kamu
  itemResponses.forEach(function (item) {
    const title = item.getItem().getTitle().toLowerCase().trim();
    const answer = item.getResponse();

    if (title.includes('nama pelapor')) {
      payload.nama_pelapor = String(answer || '');
    } else if (title.includes('unit') || title.includes('lokasi kerja')) {
      payload.unit_pelapor = String(answer || '');
    } else if (title.includes('gardu induk') || title === 'gi') {
      payload.nama_gi = String(answer || '');
    } else if (title.includes('jenis gangguan')) {
      payload.jenis_gangguan = String(answer || '');
    } else if (title.includes('waktu kejadian')) {
      payload.waktu_kejadian = answer ? new Date(answer).toISOString() : payload.waktu_kejadian;
    } else if (title.includes('deskripsi') || title.includes('kronologi')) {
      payload.deskripsi = String(answer || '');
    } else if (title.includes('kontak') || title.includes('hp') || title.includes('telepon')) {
      payload.kontak = String(answer || '');
    } else if (title.includes('foto') || title.includes('lampiran')) {
      if (Array.isArray(answer) && answer.length > 0) {
        payload.lampiran_url = 'https://drive.google.com/file/d/' + answer[0] + '/view';
      } else if (answer) {
        payload.lampiran_url = String(answer);
      }
    }
  });

  const options = {
    method: 'post',
    contentType: 'application/json',
    headers: {
      'X-Webhook-Secret': webhookSecret,
    },
    payload: JSON.stringify(payload),
    muteHttpExceptions: true,
  };

  const response = UrlFetchApp.fetch(webhookUrl, options);
  Logger.log('Webhook Status: ' + response.getResponseCode() + ' | Body: ' + response.getContentText());
}

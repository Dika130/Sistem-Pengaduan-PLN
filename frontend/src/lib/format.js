const dateTimeFmt = new Intl.DateTimeFormat('id-ID', {
  timeZone: 'Asia/Jakarta',
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});

export function formatWib(iso) {
  if (!iso) return '-';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '-';
  return `${dateTimeFmt.format(d)} WIB`;
}

export function statusBadgeClass(status) {
  switch (status) {
    case 'Baru':
      return 'badge badge-baru';
    case 'Menunggu Pemeriksaan':
      return 'badge badge-menunggu';
    case 'Dalam Pemeriksaan':
      return 'badge badge-pemeriksaan';
    case 'Dalam Penanganan':
      return 'badge badge-penanganan';
    case 'Selesai':
      return 'badge badge-selesai';
    default:
      return 'badge badge-menunggu';
  }
}

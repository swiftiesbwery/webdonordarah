// =====================================================================
// ATURAN 1 — Batasi perpindahan status (state machine)
//
//   DIAJUKAN ──verifikasi──> DIVERIFIKASI ──penuhi──> DIPENUHI ──selesaikan──> SELESAI
//      │                          │
//      └─────────tolak────────────┴──────> DITOLAK
// =====================================================================

export const LABEL_STATUS = {
  DIAJUKAN: 'Diajukan',
  DIVERIFIKASI: 'Diverifikasi',
  DIPENUHI: 'Dipenuhi',
  SELESAI: 'Selesai',
  DITOLAK: 'Ditolak',
}

export const SEMUA_STATUS = Object.keys(LABEL_STATUS)
export const STATUS_AKTIF = ['DIAJUKAN', 'DIVERIFIKASI'] // masih menunggu tindakan petugas

/** Status tujuan yang boleh dicapai dari setiap status */
export const TRANSISI = {
  DIAJUKAN: ['DIVERIFIKASI', 'DITOLAK'],
  DIVERIFIKASI: ['DIPENUHI', 'DITOLAK'],
  DIPENUHI: ['SELESAI'],
  SELESAI: [],
  DITOLAK: [],
}

/** Tindakan yang diizinkan pada setiap status (dipakai frontend untuk menampilkan tombol) */
export const AKSI_PER_STATUS = {
  DIAJUKAN: ['ubah', 'hapus', 'verifikasi', 'tolak'],
  DIVERIFIKASI: ['penuhi', 'tolak'],
  DIPENUHI: ['selesaikan'],
  SELESAI: [],
  DITOLAK: [],
}

export function bolehPindah(dari, ke) {
  return TRANSISI[dari]?.includes(ke) ?? false
}

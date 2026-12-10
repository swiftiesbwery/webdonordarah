const BULAN_PENDEK = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des']

export function formatTanggal(nilai) {
  if (!nilai) return '-'
  const d = new Date(nilai)
  return `${d.getDate()} ${BULAN_PENDEK[d.getMonth()]} ${d.getFullYear()}`
}

export function formatJam(nilai) {
  const d = new Date(nilai)
  return `${String(d.getHours()).padStart(2, '0')}.${String(d.getMinutes()).padStart(2, '0')}`
}

export const formatTanggalJam = (nilai) => `${formatTanggal(nilai)}, ${formatJam(nilai)}`

export function formatTanggalPanjang(nilai = new Date()) {
  return new Date(nilai).toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
}

export function sapaan(jam = new Date().getHours()) {
  if (jam < 11) return 'Selamat pagi'
  if (jam < 15) return 'Selamat siang'
  if (jam < 18) return 'Selamat sore'
  return 'Selamat malam'
}

/** Untuk <input type="date">: Date -> "YYYY-MM-DD" (pakai tanggal lokal) */
export function keInputTanggal(nilai) {
  const d = new Date(nilai)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

/** Pilihan filter bulan: 6 bulan terakhir */
export function opsiBulan(jumlah = 6) {
  const hasil = []
  const d = new Date()
  d.setDate(1)
  for (let i = 0; i < jumlah; i++) {
    hasil.push({
      value: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`,
      label: d.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' }),
    })
    d.setMonth(d.getMonth() - 1)
  }
  return hasil
}

export const inisial = (nama = '') =>
  nama
    .split(' ')
    .slice(0, 2)
    .map((k) => k[0])
    .join('')
    .toUpperCase()

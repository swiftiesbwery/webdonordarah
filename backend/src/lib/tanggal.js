const SATU_HARI = 24 * 60 * 60 * 1000

export function tambahHari(tanggal, hari) {
  return new Date(new Date(tanggal).getTime() + hari * SATU_HARI)
}

export function awalHari(tanggal = new Date()) {
  const d = new Date(tanggal)
  d.setHours(0, 0, 0, 0)
  return d
}

export function selisihHari(dari, ke) {
  return Math.ceil((new Date(ke) - new Date(dari)) / SATU_HARI)
}

/** "2026-12" -> { gte: 1 Des 2026, lt: 1 Jan 2027 } untuk filter Prisma */
export function rentangBulan(bulan) {
  const [tahun, bln] = bulan.split('-').map(Number)
  return { gte: new Date(tahun, bln - 1, 1), lt: new Date(tahun, bln, 1) }
}

export function umur(tanggalLahir, pada = new Date()) {
  const lahir = new Date(tanggalLahir)
  let u = pada.getFullYear() - lahir.getFullYear()
  const belumUlangTahun =
    pada.getMonth() < lahir.getMonth() ||
    (pada.getMonth() === lahir.getMonth() && pada.getDate() < lahir.getDate())
  if (belumUlangTahun) u--
  return u
}

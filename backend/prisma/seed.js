// =====================================================================
// Seed data DarahKita
// Jalankan: npx prisma db seed   (otomatis juga setelah `prisma migrate reset`)
//
// Data dibuat RELATIF terhadap tanggal hari ini dan memakai angka acak
// ber-seed, sehingga hasilnya sama setiap kali dijalankan.
//
// Kondisi khusus untuk skenario uji (lihat README):
//   PRM-0055  Diajukan      A+ x2, O- x1  -> positive case (bisa dipenuhi)
//   PRM-0054  Diverifikasi  A+ x2, O- x6  -> negative case (stok O- hanya 5)
//   Stok tersedia: A+ 24, A- 6, B+ 18, B- 4, AB+ 9, AB- 3, O+ 27, O- 5  (= 96)
// =====================================================================
import 'dotenv/config'
import bcrypt from 'bcryptjs'
import { PrismaClient } from '@prisma/client'
import { PrismaPg } from '@prisma/adapter-pg'

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) })

// ---------- util ----------
let benih = 20261209
function acak() {
  // mulberry32: generator angka acak sederhana yang bisa diulang
  benih |= 0
  benih = (benih + 0x6d2b79f5) | 0
  let t = Math.imul(benih ^ (benih >>> 15), 1 | benih)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}
const antara = (min, maks) => Math.floor(acak() * (maks - min + 1)) + min
const pilih = (arr) => arr[Math.floor(acak() * arr.length)]
const HARI = 24 * 60 * 60 * 1000
const sekarang = new Date()
const hariLalu = (n, jam = antara(7, 20), menit = antara(0, 59)) => {
  const d = new Date(sekarang.getTime() - n * HARI)
  d.setHours(jam, menit, 0, 0)
  return d > sekarang ? new Date(sekarang.getTime() - antara(5, 60) * 60 * 1000) : d
}
const tanggalSaja = (d) => new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()))
const tambahJam = (d, jam) => {
  const hasil = new Date(d.getTime() + jam * 60 * 60 * 1000)
  return hasil > sekarang ? new Date(sekarang.getTime() - 60 * 1000) : hasil
}

// ---------- master ----------
const GOLONGAN = [
  { id: 1, kode: 'A+', stokMinimum: 10 },
  { id: 2, kode: 'A-', stokMinimum: 8 },
  { id: 3, kode: 'B+', stokMinimum: 10 },
  { id: 4, kode: 'B-', stokMinimum: 8 },
  { id: 5, kode: 'AB+', stokMinimum: 5 },
  { id: 6, kode: 'AB-', stokMinimum: 5 },
  { id: 7, kode: 'O+', stokMinimum: 10 },
  { id: 8, kode: 'O-', stokMinimum: 8 },
]
const G = Object.fromEntries(GOLONGAN.map((g) => [g.kode, g.id]))

const RUMAH_SAKIT = [
  { id: 1, nama: 'RS Sehat Sentosa', alamat: 'Jl. Contoh Raya No. 10', telepon: '0310000001' },
  { id: 2, nama: 'RS Harapan Bunda', alamat: 'Jl. Melati No. 5', telepon: '0310000002' },
  { id: 3, nama: 'RSUD Kota Contoh', alamat: 'Jl. Pahlawan No. 1', telepon: '0310000003' },
  { id: 4, nama: 'Klinik Medika Utama', alamat: 'Jl. Kenanga No. 21', telepon: '0310000004' },
  { id: 5, nama: 'RSIA Kasih Ibu', alamat: 'Jl. Anggrek No. 8', telepon: '0310000005' },
]

const NAMA_L = ['Andi', 'Budi', 'Rizky', 'Fajar', 'Dimas', 'Agus', 'Hendra', 'Yoga', 'Bayu', 'Arif', 'Eko', 'Galih', 'Ilham', 'Joko', 'Reza', 'Taufik', 'Wahyu', 'Yusuf', 'Hafiz', 'Bagus']
const NAMA_P = ['Dewi', 'Sari', 'Rina', 'Ayu', 'Putri', 'Fitri', 'Lestari', 'Nadia', 'Intan', 'Wulan', 'Maya', 'Rahma', 'Tari', 'Nur', 'Citra', 'Dian', 'Indah', 'Laila', 'Mega', 'Salsa']
const MARGA = ['Pratama', 'Saputra', 'Wijaya', 'Santoso', 'Hidayat', 'Kurniawan', 'Setiawan', 'Rahmawati', 'Permata', 'Utami', 'Nugroho', 'Firmansyah', 'Lestari', 'Maharani', 'Ramadhan', 'Purnomo']
const KOTA = ['Sukolilo', 'Keputih', 'Mulyorejo', 'Gubeng', 'Rungkut', 'Wonokromo', 'Tambaksari', 'Kenjeran']

// Proporsi golongan di populasi (perkiraan): O+ & A+ & B+ paling banyak
const BOBOT_GOLONGAN = [['O+', 38], ['A+', 26], ['B+', 24], ['AB+', 6], ['O-', 2], ['A-', 2], ['B-', 1], ['AB-', 1]]
function golonganAcak() {
  const total = BOBOT_GOLONGAN.reduce((t, [, b]) => t + b, 0)
  let r = acak() * total
  for (const [kode, b] of BOBOT_GOLONGAN) {
    if ((r -= b) < 0) return G[kode]
  }
  return G['O+']
}

// ---------- penampung data ----------
const pendonor = []
const donasi = []
const kantong = []
const permintaan = []
const detail = []
const alokasi = []
const log = []
let nomorTelepon = 812000000

function pendonorBaru(golonganId) {
  const lk = acak() < 0.55
  const p = {
    id: pendonor.length + 1,
    nama: `${pilih(lk ? NAMA_L : NAMA_P)} ${pilih(MARGA)}`,
    jenisKelamin: lk ? 'L' : 'P',
    tanggalLahir: new Date(Date.UTC(antara(1968, 2006), antara(0, 11), antara(1, 28))),
    telepon: `0${nomorTelepon++}${antara(10, 99)}`,
    alamat: `Kec. ${pilih(KOTA)}, Surabaya`,
    golonganId,
    createdAt: hariLalu(antara(90, 400)),
    terakhir: null, // tanggal donasi terakhir (hanya untuk proses seed)
  }
  pendonor.push(p)
  return p
}

/** Cari pendonor yang sudah melewati jeda 60 hari, atau buat pendonor baru */
function ambilPendonorLayak(golonganId, tanggal) {
  const kandidat = pendonor.filter(
    (p) => p.golonganId === golonganId && (!p.terakhir || tanggal - p.terakhir >= 61 * HARI),
  )
  if (kandidat.length && acak() < 0.35) return pilih(kandidat)
  return pendonorBaru(golonganId)
}

// "Tugas" kantong dikumpulkan dulu, lalu diberi pendonor berurutan menurut tanggal
const tugasKantong = []
function rencanakanKantong(golonganId, tanggalAmbil, status, permintaanId = null, waktuAlokasi = null) {
  const t = { golonganId, tanggalAmbil, status, permintaanId, waktuAlokasi }
  tugasKantong.push(t)
  return t
}

// ---------- permintaan ----------
const STATUS_EKOR = {
  34: 'DIPENUHI', 35: 'DIPENUHI', 36: 'DIPENUHI', 37: 'DIPENUHI', 38: 'DIPENUHI', 39: 'DIPENUHI',
  40: 'DIVERIFIKASI', 41: 'DIAJUKAN', 42: 'DIPENUHI', 43: 'DIVERIFIKASI', 44: 'DIAJUKAN',
  45: 'DIAJUKAN', 46: 'DIVERIFIKASI', 47: 'DIAJUKAN', 48: 'DIAJUKAN', 49: 'DIVERIFIKASI',
  50: 'DIAJUKAN', 51: 'DITOLAK', 52: 'DIPENUHI', 53: 'DIPENUHI', 54: 'DIVERIFIKASI', 55: 'DIAJUKAN',
}
const DITOLAK_AWAL = [7, 19]

// Permintaan dengan isi tetap (agar sesuai skenario uji)
const KHUSUS = {
  51: { namaPemohon: 'Keluarga pasien (Pak Andi)', rs: 3, kebutuhan: [['O-', 6]], alasan: 'Stok O- tidak mencukupi, pemohon dirujuk ke UDD terdekat' },
  52: { namaPemohon: 'Bank Darah RS Sehat Sentosa', rs: 1, kebutuhan: [['AB+', 1]] },
  53: { namaPemohon: 'Klinik Medika Utama', rs: 4, kebutuhan: [['O+', 3]] },
  54: { namaPemohon: 'Keluarga pasien (Bu Rina)', rs: 1, kebutuhan: [['A+', 2], ['O-', 6]], kontak: '081200000000' },
  55: { namaPemohon: 'Bank Darah RS Sehat Sentosa', rs: 1, kebutuhan: [['A+', 2], ['O-', 1]] },
}

function pemohonAcak(rs) {
  if (acak() < 0.45) return `Bank Darah ${RUMAH_SAKIT[rs - 1].nama}`
  const lk = acak() < 0.5
  return `Keluarga pasien (${lk ? 'Pak' : 'Bu'} ${pilih(lk ? NAMA_L : NAMA_P)})`
}

function kebutuhanAcak() {
  const jumlahJenis = acak() < 0.75 ? 1 : 2
  const hasil = new Map()
  while (hasil.size < jumlahJenis) hasil.set(golonganAcak(), antara(1, 3))
  return [...hasil.entries()]
}

const petugasAcak = () => (acak() < 0.6 ? 1 : 2)

for (let id = 1; id <= 55; id++) {
  // id 1-33 tersebar 40..6 hari lalu (satu per hari), id 34-55 dalam ~5 hari terakhir (tiap 5,5 jam)
  // sehingga urutan id selalu sama dengan urutan waktu pengajuan
  const createdAt =
    id <= 33
      ? hariLalu(Math.round(40 - ((id - 1) * 34) / 32))
      : new Date(sekarang.getTime() - ((55 - id) * 5.5 + 0.5) * 60 * 60 * 1000 - antara(0, 20) * 60 * 1000)
  const status = id <= 33 ? (DITOLAK_AWAL.includes(id) ? 'DITOLAK' : 'SELESAI') : STATUS_EKOR[id]
  const khusus = KHUSUS[id]
  const rs = khusus?.rs ?? antara(1, 5)
  const kebutuhan = khusus ? khusus.kebutuhan.map(([k, j]) => [G[k], j]) : kebutuhanAcak()

  const dibutuhkan = new Date(createdAt.getTime() + antara(1, 3) * HARI)
  const p = {
    id,
    namaPemohon: khusus?.namaPemohon ?? pemohonAcak(rs),
    kontak: khusus?.kontak ?? `08${antara(11, 59)}${antara(1000000, 9999999)}`,
    rumahSakitId: rs,
    dibutuhkanSebelum: tanggalSaja(id >= 54 ? new Date(sekarang.getTime() + HARI) : dibutuhkan),
    catatan: acak() < 0.3 ? pilih(['Pasien operasi caesar', 'Pasien DBD trombosit rendah', 'Persiapan operasi besok pagi', 'Pasien kecelakaan lalu lintas']) : null,
    status,
    alasanTolak: null,
    createdAt,
    updatedAt: createdAt,
  }
  permintaan.push(p)
  kebutuhan.forEach(([golonganId, jumlah]) => detail.push({ permintaanId: id, golonganId, jumlah }))

  // Riwayat status (log) mengikuti status akhir
  const petugas = petugasAcak()
  log.push({ permintaanId: id, dariStatus: null, keStatus: 'DIAJUKAN', petugasId: null, keterangan: 'Diajukan melalui formulir publik', createdAt })
  let waktu = createdAt
  const catatLog = (dari, ke, jam, keterangan) => {
    waktu = tambahJam(waktu, jam)
    log.push({ permintaanId: id, dariStatus: dari, keStatus: ke, petugasId: petugas, keterangan, createdAt: waktu })
    p.updatedAt = waktu
  }

  if (status === 'DITOLAK') {
    p.alasanTolak = khusus?.alasan ?? pilih(['Data pasien tidak lengkap', 'Permintaan ganda dengan pengajuan sebelumnya'])
    catatLog('DIAJUKAN', 'DITOLAK', antara(1, 3), p.alasanTolak)
  }
  if (['DIVERIFIKASI', 'DIPENUHI', 'SELESAI'].includes(status)) {
    catatLog('DIAJUKAN', 'DIVERIFIKASI', id >= 54 ? 1 : antara(1, 3), 'Data pemohon telah diperiksa')
  }
  if (['DIPENUHI', 'SELESAI'].includes(status)) {
    catatLog('DIVERIFIKASI', 'DIPENUHI', antara(1, 4), 'Kantong dengan kedaluwarsa terdekat dialokasikan')
    const waktuAlokasi = waktu
    for (const [golonganId, jumlah] of kebutuhan) {
      for (let i = 0; i < jumlah; i++) {
        const umurKantong = antara(2, 25)
        rencanakanKantong(
          golonganId,
          new Date(waktuAlokasi.getTime() - umurKantong * HARI - antara(1, 8) * 60 * 60 * 1000),
          status === 'SELESAI' ? 'TERPAKAI' : 'DIALOKASIKAN',
          id,
          waktuAlokasi,
        )
      }
    }
  }
  if (status === 'SELESAI') {
    catatLog('DIPENUHI', 'SELESAI', antara(2, 10), 'Kantong diserahkan ke rumah sakit')
  }
}

// ---------- stok tersedia (96 kantong) ----------
const STOK = { 'A+': 24, 'A-': 6, 'B+': 18, 'B-': 4, 'AB+': 9, 'AB-': 3, 'O+': 27, 'O-': 5 }
// 5 kantong hampir kedaluwarsa: [golongan, sisa hari]
const HAMPIR = [['O+', 2], ['A+', 3], ['B+', 5], ['O-', 6], ['AB+', 7]]
for (const [kode, jumlah] of Object.entries(STOK)) {
  const hampir = HAMPIR.filter(([k]) => k === kode)
  for (let i = 0; i < jumlah; i++) {
    const umurKantong = i < hampir.length ? 35 - hampir[i][1] : antara(1, 27)
    rencanakanKantong(G[kode], hariLalu(umurKantong, 9, antara(0, 59)), 'TERSEDIA')
  }
}
// Kantong kedaluwarsa yang belum dimusnahkan (tidak dihitung sebagai stok)
;[['A+', 37], ['O+', 38], ['B+', 40]].forEach(([kode, umurKantong]) => rencanakanKantong(G[kode], hariLalu(umurKantong), 'TERSEDIA'))
// Kantong yang sudah dimusnahkan
;[['O+', 50], ['A+', 55], ['AB+', 58], ['B+', 60]].forEach(([kode, umurKantong]) => rencanakanKantong(G[kode], hariLalu(umurKantong), 'DIMUSNAHKAN'))

// ---------- pendonor & donasi untuk setiap kantong (urut tanggal, patuhi jeda 60 hari) ----------
tugasKantong.sort((a, b) => a.tanggalAmbil - b.tanggalAmbil)
for (const t of tugasKantong) {
  const p = ambilPendonorLayak(t.golonganId, t.tanggalAmbil)
  p.terakhir = t.tanggalAmbil
  if (p.createdAt > t.tanggalAmbil) p.createdAt = new Date(t.tanggalAmbil.getTime() - 30 * HARI)

  const d = {
    id: donasi.length + 1,
    pendonorId: p.id,
    petugasId: petugasAcak(),
    tanggal: t.tanggalAmbil,
    beratBadan: antara(50, 85),
    hemoglobin: antara(125, 165) / 10,
    tekananDarah: `${antara(110, 130)}/${antara(70, 85)}`,
    catatan: null,
    createdAt: t.tanggalAmbil,
  }
  donasi.push(d)

  const k = {
    id: kantong.length + 1,
    donasiId: d.id,
    golonganId: t.golonganId,
    volumeMl: acak() < 0.8 ? 350 : 450,
    tanggalAmbil: t.tanggalAmbil,
    tanggalKedaluwarsa: new Date(t.tanggalAmbil.getTime() + 35 * HARI),
    status: t.status,
    createdAt: t.tanggalAmbil,
    updatedAt: t.waktuAlokasi ?? t.tanggalAmbil,
  }
  kantong.push(k)
  if (t.permintaanId) alokasi.push({ permintaanId: t.permintaanId, kantongId: k.id, dialokasikanPada: t.waktuAlokasi })
}

// Pendonor terdaftar yang belum pernah donor
for (let i = 0; i < 24; i++) pendonorBaru(golonganAcak())

// ---------- tulis ke database ----------
async function main() {
  console.log('Mengosongkan tabel...')
  await prisma.$executeRawUnsafe(
    'TRUNCATE "LogStatus", "AlokasiKantong", "DetailPermintaan", "Permintaan", "Kantong", "Donasi", "Pendonor", "RumahSakit", "GolonganDarah", "Petugas" RESTART IDENTITY CASCADE',
  )

  const password = await bcrypt.hash('password123', 10)
  await prisma.petugas.createMany({
    data: [
      { id: 1, nama: 'Dewi Kartika', email: 'dewi@darahkita.test', password },
      { id: 2, nama: 'Budi Santoso', email: 'budi@darahkita.test', password },
    ],
  })
  await prisma.golonganDarah.createMany({ data: GOLONGAN })
  await prisma.rumahSakit.createMany({ data: RUMAH_SAKIT })
  await prisma.pendonor.createMany({ data: pendonor.map(({ terakhir, ...p }) => ({ ...p, updatedAt: p.createdAt })) })
  await prisma.donasi.createMany({ data: donasi })
  await prisma.kantong.createMany({ data: kantong })
  await prisma.permintaan.createMany({ data: permintaan })
  await prisma.detailPermintaan.createMany({ data: detail })
  await prisma.alokasiKantong.createMany({ data: alokasi })
  await prisma.logStatus.createMany({ data: log })

  // Karena id diisi manual, setel ulang sequence agar insert berikutnya tidak bentrok
  for (const tabel of ['Petugas', 'GolonganDarah', 'RumahSakit', 'Pendonor', 'Donasi', 'Kantong', 'Permintaan', 'DetailPermintaan', 'LogStatus']) {
    await prisma.$executeRawUnsafe(`SELECT setval(pg_get_serial_sequence('"${tabel}"', 'id'), (SELECT MAX(id) FROM "${tabel}"))`)
  }

  const hitung = (s) => permintaan.filter((p) => p.status === s).length
  console.log(`✔ ${pendonor.length} pendonor, ${donasi.length} donasi, ${kantong.length} kantong`)
  console.log(`✔ ${permintaan.length} permintaan — Diajukan ${hitung('DIAJUKAN')}, Diverifikasi ${hitung('DIVERIFIKASI')}, Dipenuhi ${hitung('DIPENUHI')}, Selesai ${hitung('SELESAI')}, Ditolak ${hitung('DITOLAK')}`)
  console.log('✔ Login petugas: dewi@darahkita.test / password123')
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(() => prisma.$disconnect())

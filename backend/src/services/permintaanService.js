import { z } from 'zod'
import { prisma } from '../lib/prisma.js'
import { AppError, notFound } from '../lib/errors.js'
import { validate } from '../lib/validate.js'
import { buatKode, idDariKode, PREFIX } from '../lib/kode.js'
import { rentangBulan } from '../lib/tanggal.js'
import { AKSI_PER_STATUS, LABEL_STATUS, SEMUA_STATUS, STATUS_AKTIF, bolehPindah } from '../rules/statusPermintaan.js'
import { stokPerGolongan, syaratKantongTersedia } from './stokService.js'

// ---------------------------------------------------------------------
// Bentuk data yang dikirim ke frontend
// ---------------------------------------------------------------------

const includeRingkas = {
  rumahSakit: { select: { id: true, nama: true } },
  detail: {
    include: { golongan: { select: { id: true, kode: true } } },
    orderBy: { golonganId: 'asc' },
  },
}

function bentukRingkas(p) {
  return {
    id: p.id,
    kode: buatKode(PREFIX.permintaan, p.id),
    namaPemohon: p.namaPemohon,
    kontak: p.kontak,
    rumahSakit: p.rumahSakit,
    dibutuhkanSebelum: p.dibutuhkanSebelum,
    urgent: p.urgent,
    status: p.status,
    statusLabel: LABEL_STATUS[p.status],
    createdAt: p.createdAt,
    kebutuhan: p.detail.map((d) => ({ golonganId: d.golonganId, golongan: d.golongan.kode, jumlah: d.jumlah })),
    totalKantong: p.detail.reduce((total, d) => total + d.jumlah, 0),
  }
}

// ---------------------------------------------------------------------
// DAFTAR: pencarian + filter + pengurutan + pagination
// ---------------------------------------------------------------------

// Permintaan urgent SELALU di urutan paling atas (prioritas), baru diurutkan sesuai pilihan.
const DULUKAN_URGENT = { urgent: 'desc' } // true lebih dulu dari false
const URUTAN = {
  terbaru: [DULUKAN_URGENT, { createdAt: 'desc' }, { id: 'desc' }],
  terlama: [DULUKAN_URGENT, { createdAt: 'asc' }, { id: 'asc' }],
  dibutuhkan: [DULUKAN_URGENT, { dibutuhkanSebelum: 'asc' }, { id: 'asc' }],
  pemohon: [DULUKAN_URGENT, { namaPemohon: 'asc' }, { id: 'asc' }],
}

const daftarQuerySchema = z.object({
  q: z.string().trim().max(100).optional(),
  status: z.enum(SEMUA_STATUS).optional(),
  golonganId: z.coerce.number().int().positive().optional(),
  bulan: z
    .string()
    .regex(/^\d{4}-(0[1-9]|1[0-2])$/, 'Format bulan: YYYY-MM')
    .optional(),
  sort: z.enum(Object.keys(URUTAN)).default('terbaru'),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(8),
})

/**
 * Filter selain status. Dipisah agar rekap per status (chip "Diajukan (7)")
 * dihitung dari SELURUH data yang cocok dengan filter, bukan hanya halaman aktif.
 */
export function buatFilterPermintaan({ q, golonganId, bulan }) {
  const where = {}
  if (q) {
    const id = idDariKode(q, PREFIX.permintaan)
    where.OR = [
      { namaPemohon: { contains: q, mode: 'insensitive' } },
      { rumahSakit: { nama: { contains: q, mode: 'insensitive' } } },
      ...(id ? [{ id }] : []),
    ]
  }
  if (golonganId) where.detail = { some: { golonganId } }
  if (bulan) where.createdAt = rentangBulan(bulan)
  return where
}

export async function daftarPermintaan(queryMentah) {
  const query = validate(daftarQuerySchema, queryMentah)
  const where = buatFilterPermintaan(query)
  const whereLengkap = query.status ? { ...where, status: query.status } : where

  const [rows, total, perStatus] = await Promise.all([
    prisma.permintaan.findMany({
      where: whereLengkap,
      include: includeRingkas,
      orderBy: URUTAN[query.sort],
      skip: (query.page - 1) * query.limit,
      take: query.limit,
    }),
    prisma.permintaan.count({ where: whereLengkap }),
    prisma.permintaan.groupBy({ by: ['status'], where, _count: { _all: true } }),
  ])

  const statusCounts = Object.fromEntries(SEMUA_STATUS.map((s) => [s, 0]))
  for (const g of perStatus) statusCounts[g.status] = g._count._all
  statusCounts.SEMUA = Object.values(statusCounts).reduce((a, b) => a + b, 0)

  return {
    data: rows.map(bentukRingkas),
    meta: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / query.limit)),
      sort: query.sort,
      statusCounts,
    },
  }
}

// ---------------------------------------------------------------------
// DETAIL
// ---------------------------------------------------------------------

export async function ambilPermintaan(id) {
  const p = await prisma.permintaan.findUnique({
    where: { id },
    include: {
      ...includeRingkas,
      rumahSakit: true,
      alokasi: {
        include: { kantong: { include: { golongan: { select: { kode: true } } } } },
        orderBy: { kantongId: 'asc' },
      },
      log: {
        include: { petugas: { select: { nama: true } } },
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      },
    },
  })
  if (!p) throw notFound('Permintaan tidak ditemukan')

  const stok = await stokPerGolongan()
  const stokMap = new Map(stok.map((s) => [s.id, s.stok]))

  const ringkas = bentukRingkas(p)
  const kebutuhan = ringkas.kebutuhan.map((k) => {
    const stokTersedia = stokMap.get(k.golonganId) ?? 0
    return { ...k, stokTersedia, cukup: stokTersedia >= k.jumlah, kekurangan: Math.max(0, k.jumlah - stokTersedia) }
  })

  return {
    ...ringkas,
    kebutuhan,
    rumahSakit: p.rumahSakit,
    catatan: p.catatan,
    alasanTolak: p.alasanTolak,
    updatedAt: p.updatedAt,
    aksiTersedia: AKSI_PER_STATUS[p.status],
    stokCukup: kebutuhan.every((k) => k.cukup),
    alokasi: p.alokasi.map((a) => ({
      kantongId: a.kantongId,
      kode: buatKode(PREFIX.kantong, a.kantongId),
      golongan: a.kantong.golongan.kode,
      volumeMl: a.kantong.volumeMl,
      tanggalKedaluwarsa: a.kantong.tanggalKedaluwarsa,
      statusKantong: a.kantong.status,
      dialokasikanPada: a.dialokasikanPada,
    })),
    riwayat: p.log.map((l) => ({
      id: l.id,
      dariStatus: l.dariStatus,
      keStatus: l.keStatus,
      keStatusLabel: LABEL_STATUS[l.keStatus],
      keterangan: l.keterangan,
      petugas: l.petugas?.nama ?? null,
      createdAt: l.createdAt,
    })),
  }
}

// ---------------------------------------------------------------------
// CREATE / UPDATE / DELETE
// ---------------------------------------------------------------------

/** Pastikan rumah sakit & golongan yang dipilih benar-benar ada di database */
async function cekReferensi(input) {
  const ids = input.detail.map((d) => d.golonganId)
  const [rs, jumlahGolongan] = await Promise.all([
    prisma.rumahSakit.findUnique({ where: { id: input.rumahSakitId } }),
    prisma.golonganDarah.count({ where: { id: { in: ids } } }),
  ])
  const errors = {}
  if (!rs) errors.rumahSakitId = 'Rumah sakit tidak ditemukan'
  if (jumlahGolongan !== ids.length) errors.detail = 'Ada golongan darah yang tidak dikenal'
  if (Object.keys(errors).length) throw new AppError(400, 'Data tidak valid. Periksa kembali isian formulir.', { errors })
}

const dataInduk = (input) => ({
  namaPemohon: input.namaPemohon,
  kontak: input.kontak,
  rumahSakitId: input.rumahSakitId,
  dibutuhkanSebelum: input.dibutuhkanSebelum,
  catatan: input.catatan,
  urgent: input.urgent,
})

export async function buatPermintaan(input, petugasId = null) {
  await cekReferensi(input)

  // Induk + detail + log dibuat dalam satu transaksi
  const permintaan = await prisma.$transaction(async (tx) => {
    const p = await tx.permintaan.create({
      data: { ...dataInduk(input), detail: { create: input.detail } },
    })
    await tx.logStatus.create({
      data: {
        permintaanId: p.id,
        dariStatus: null,
        keStatus: 'DIAJUKAN',
        petugasId,
        keterangan: petugasId ? 'Dicatat oleh petugas' : 'Diajukan melalui formulir publik',
      },
    })
    return p
  })

  return ambilPermintaan(permintaan.id)
}

export async function ubahPermintaan(id, input) {
  await cekReferensi(input)

  await prisma.$transaction(async (tx) => {
    const p = await tx.permintaan.findUnique({ where: { id } })
    if (!p) throw notFound('Permintaan tidak ditemukan')
    if (!AKSI_PER_STATUS[p.status].includes('ubah')) {
      throw new AppError(409, `Permintaan berstatus ${LABEL_STATUS[p.status]} tidak dapat diubah lagi`)
    }
    // Update bersyarat: gagal jika status berubah di tengah jalan (misal baru diverifikasi)
    const hasil = await tx.permintaan.updateMany({ where: { id, status: 'DIAJUKAN' }, data: dataInduk(input) })
    if (hasil.count === 0) throw new AppError(409, 'Permintaan baru saja diproses petugas lain. Muat ulang halaman.')

    await tx.detailPermintaan.deleteMany({ where: { permintaanId: id } })
    await tx.detailPermintaan.createMany({ data: input.detail.map((d) => ({ ...d, permintaanId: id })) })
  })

  return ambilPermintaan(id)
}

export async function hapusPermintaan(id) {
  const p = await prisma.permintaan.findUnique({ where: { id } })
  if (!p) throw notFound('Permintaan tidak ditemukan')
  if (!AKSI_PER_STATUS[p.status].includes('hapus')) {
    throw new AppError(409, `Permintaan berstatus ${LABEL_STATUS[p.status]} tidak dapat dihapus`)
  }
  // detail & log ikut terhapus (onDelete: Cascade)
  const hasil = await prisma.permintaan.deleteMany({ where: { id, status: 'DIAJUKAN' } })
  if (hasil.count === 0) throw new AppError(409, 'Permintaan baru saja diproses petugas lain')
}

// ---------------------------------------------------------------------
// PERPINDAHAN STATUS
// ---------------------------------------------------------------------

/**
 * Dipanggil DI DALAM transaksi.
 *  - ATURAN 1: tolak perpindahan yang tidak ada di TRANSISI (409)
 *  - ATURAN 3: update bersyarat `where: { id, status: statusLama }`.
 *    Jika dua request datang bersamaan (klik ganda / dua petugas), PostgreSQL
 *    mengunci baris; request kedua mendapati status sudah berubah -> count 0 -> 409.
 *  - Mencatat log perpindahan status.
 */
async function pindahStatus(tx, id, statusBaru, { petugasId, keterangan = null, dataTambahan = {} }) {
  const p = await tx.permintaan.findUnique({
    where: { id },
    include: { detail: { include: { golongan: true }, orderBy: { golonganId: 'asc' } } },
  })
  if (!p) throw notFound('Permintaan tidak ditemukan')

  if (!bolehPindah(p.status, statusBaru)) {
    const pesan =
      p.status === statusBaru
        ? `Permintaan sudah berstatus ${LABEL_STATUS[statusBaru]}. Tidak ada perubahan yang disimpan.`
        : `Permintaan berstatus ${LABEL_STATUS[p.status]} tidak dapat diubah menjadi ${LABEL_STATUS[statusBaru]}.`
    throw new AppError(409, pesan, { statusSaatIni: p.status })
  }

  const hasil = await tx.permintaan.updateMany({
    where: { id, status: p.status },
    data: { status: statusBaru, ...dataTambahan },
  })
  if (hasil.count === 0) {
    throw new AppError(409, 'Permintaan baru saja diproses oleh petugas lain. Muat ulang halaman.')
  }

  await tx.logStatus.create({
    data: { permintaanId: id, dariStatus: p.status, keStatus: statusBaru, keterangan, petugasId },
  })

  return p
}

export async function verifikasiPermintaan(id, petugasId) {
  await prisma.$transaction((tx) =>
    pindahStatus(tx, id, 'DIVERIFIKASI', { petugasId, keterangan: 'Data pemohon telah diperiksa' }),
  )
  return ambilPermintaan(id)
}

export async function tolakPermintaan(id, alasan, petugasId) {
  await prisma.$transaction((tx) =>
    pindahStatus(tx, id, 'DITOLAK', { petugasId, keterangan: alasan, dataTambahan: { alasanTolak: alasan } }),
  )
  return ambilPermintaan(id)
}

/**
 * AKSI UTAMA — memenuhi permintaan. Semua langkah dalam SATU transaksi:
 *   1. status DIVERIFIKASI -> DIPENUHI  (+ log)
 *   2. untuk tiap golongan: pilih kantong TERSEDIA dengan kedaluwarsa terdekat (FEFO)
 *   3. ubah kantong menjadi DIALOKASIKAN (stok berkurang)
 *   4. catat ke tabel penghubung AlokasiKantong
 * ATURAN 2: jika stok satu golongan saja kurang, lempar error -> PostgreSQL
 * me-ROLLBACK semuanya (status kembali Diverifikasi, kantong golongan lain
 * yang sempat dialokasikan dikembalikan menjadi TERSEDIA).
 */
export async function penuhiPermintaan(id, petugasId) {
  await prisma.$transaction(async (tx) => {
    const p = await pindahStatus(tx, id, 'DIPENUHI', {
      petugasId,
      keterangan: 'Kantong dengan kedaluwarsa terdekat dialokasikan',
    })

    const sekarang = new Date()
    const kekurangan = []

    for (const d of p.detail) {
      const kandidat = await tx.kantong.findMany({
        where: { golonganId: d.golonganId, ...syaratKantongTersedia(sekarang) },
        orderBy: [{ tanggalKedaluwarsa: 'asc' }, { id: 'asc' }],
        take: d.jumlah,
        select: { id: true },
      })

      if (kandidat.length < d.jumlah) {
        kekurangan.push({ golonganId: d.golonganId, golongan: d.golongan.kode, diminta: d.jumlah, tersedia: kandidat.length })
        continue
      }

      const ids = kandidat.map((k) => k.id)
      const diubah = await tx.kantong.updateMany({
        where: { id: { in: ids }, status: 'TERSEDIA' }, // hanya kantong yang belum diambil permintaan lain
        data: { status: 'DIALOKASIKAN' },
      })
      if (diubah.count !== ids.length) {
        throw new AppError(409, 'Sebagian kantong baru saja dialokasikan ke permintaan lain. Silakan coba lagi.')
      }

      await tx.alokasiKantong.createMany({
        data: ids.map((kantongId) => ({ permintaanId: id, kantongId })),
      })
    }

    if (kekurangan.length > 0) {
      const rincian = kekurangan.map((k) => `${k.golongan} (diminta ${k.diminta}, tersedia ${k.tersedia})`).join(', ')
      throw new AppError(
        422,
        `Stok ${rincian} tidak mencukupi. Tidak ada perubahan yang disimpan: status tetap Diverifikasi.`,
        { kekurangan },
      )
    }
  })

  return ambilPermintaan(id)
}

/** Kantong diserahkan ke rumah sakit: DIPENUHI -> SELESAI, kantong DIALOKASIKAN -> TERPAKAI */
export async function selesaikanPermintaan(id, petugasId) {
  await prisma.$transaction(async (tx) => {
    await pindahStatus(tx, id, 'SELESAI', { petugasId, keterangan: 'Kantong diserahkan ke rumah sakit' })
    const alokasi = await tx.alokasiKantong.findMany({ where: { permintaanId: id }, select: { kantongId: true } })
    await tx.kantong.updateMany({
      where: { id: { in: alokasi.map((a) => a.kantongId) }, status: 'DIALOKASIKAN' },
      data: { status: 'TERPAKAI' },
    })
  })
  return ambilPermintaan(id)
}

// ---------------------------------------------------------------------
// PERINGATAN: stok untuk permintaan urgent yang masih aktif
// ---------------------------------------------------------------------

/**
 * Fungsi murni (mudah diuji): menjumlahkan kebutuhan semua permintaan urgent aktif per golongan,
 * lalu membandingkannya dengan stok.
 *   KURANG  = stok < total kebutuhan urgent (tidak semua bisa dipenuhi)
 *   MENIPIS = stok cukup, tetapi sisanya setelah semua urgent dipenuhi di bawah stok minimum golongan
 */
export function hitungPeringatanUrgent(permintaanUrgent, stok) {
  const kebutuhan = new Map() // golonganId -> { total, permintaan: [{ id, kode, jumlah }] }
  for (const p of permintaanUrgent) {
    for (const d of p.detail) {
      const k = kebutuhan.get(d.golonganId) ?? { total: 0, permintaan: [] }
      k.total += d.jumlah
      k.permintaan.push({ id: p.id, kode: buatKode(PREFIX.permintaan, p.id), jumlah: d.jumlah })
      kebutuhan.set(d.golonganId, k)
    }
  }

  const peringatan = []
  for (const g of stok) {
    const k = kebutuhan.get(g.id)
    if (!k) continue
    const sisa = g.stok - k.total
    if (sisa >= g.stokMinimum) continue // masih aman
    peringatan.push({
      golonganId: g.id,
      golongan: g.kode,
      stok: g.stok,
      stokMinimum: g.stokMinimum,
      dibutuhkan: k.total,
      kekurangan: Math.max(0, -sisa),
      sisaSetelahDipenuhi: Math.max(0, sisa),
      tingkat: sisa < 0 ? 'KURANG' : 'MENIPIS',
      permintaan: k.permintaan,
    })
  }
  // yang paling parah di atas
  peringatan.sort((a, b) => (a.tingkat === b.tingkat ? b.kekurangan - a.kekurangan : a.tingkat === 'KURANG' ? -1 : 1))
  return { jumlahUrgentAktif: permintaanUrgent.length, peringatan }
}

export async function peringatanUrgent() {
  const [aktif, stok] = await Promise.all([
    prisma.permintaan.findMany({
      where: { urgent: true, status: { in: STATUS_AKTIF } },
      include: { detail: true },
      orderBy: { createdAt: 'asc' },
    }),
    stokPerGolongan(),
  ])
  return hitungPeringatanUrgent(aktif, stok)
}

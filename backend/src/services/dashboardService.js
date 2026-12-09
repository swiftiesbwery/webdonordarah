import { prisma } from '../lib/prisma.js'
import { buatKode, PREFIX } from '../lib/kode.js'
import { selisihHari, tambahHari } from '../lib/tanggal.js'
import { AMBANG_HAMPIR_KEDALUWARSA_HARI } from '../rules/konstanta.js'
import { LABEL_STATUS, SEMUA_STATUS, STATUS_AKTIF } from '../rules/statusPermintaan.js'
import { stokPerGolongan, syaratKantongTersedia } from './stokService.js'
import { daftarPermintaan } from './permintaanService.js'

/** Semua angka dashboard dihitung langsung dari database setiap kali diminta. */
export async function ringkasanDashboard() {
  const sekarang = new Date()
  const batasHampir = tambahHari(sekarang, AMBANG_HAMPIR_KEDALUWARSA_HARI)
  const awalBulan = new Date(sekarang.getFullYear(), sekarang.getMonth(), 1)
  const whereHampir = { ...syaratKantongTersedia(sekarang), tanggalKedaluwarsa: { gt: sekarang, lte: batasHampir } }

  const [stok, perStatus, jumlahHampir, daftarHampir, donasiBulanIni, terbaru] = await Promise.all([
    stokPerGolongan(),
    prisma.permintaan.groupBy({ by: ['status'], _count: { _all: true } }),
    prisma.kantong.count({ where: whereHampir }),
    prisma.kantong.findMany({
      where: whereHampir,
      orderBy: { tanggalKedaluwarsa: 'asc' },
      take: 5,
      include: { golongan: { select: { kode: true } } },
    }),
    prisma.donasi.count({ where: { tanggal: { gte: awalBulan } } }),
    daftarPermintaan({ limit: 5, sort: 'terbaru' }), // pakai fungsi yang sama dengan halaman daftar
  ])

  const statusCounts = Object.fromEntries(SEMUA_STATUS.map((s) => [s, 0]))
  for (const g of perStatus) statusCounts[g.status] = g._count._all
  const totalPermintaan = Object.values(statusCounts).reduce((a, b) => a + b, 0)

  return {
    diperbaruiPada: sekarang,
    kartu: {
      totalStok: stok.reduce((total, g) => total + g.stok, 0),
      jumlahGolongan: stok.length,
      golonganMenipis: stok.filter((g) => g.status !== 'AMAN').length,
      permintaanAktif: STATUS_AKTIF.reduce((total, s) => total + statusCounts[s], 0),
      hampirKedaluwarsa: jumlahHampir,
      ambangHampirKedaluwarsaHari: AMBANG_HAMPIR_KEDALUWARSA_HARI,
      donasiBulanIni,
    },
    stokPerGolongan: stok,
    perStatus: {
      total: totalPermintaan,
      items: SEMUA_STATUS.map((s) => ({ status: s, label: LABEL_STATUS[s], jumlah: statusCounts[s] })),
    },
    permintaanTerbaru: terbaru.data,
    hampirKedaluwarsa: daftarHampir.map((k) => ({
      id: k.id,
      kode: buatKode(PREFIX.kantong, k.id),
      golongan: k.golongan.kode,
      tanggalKedaluwarsa: k.tanggalKedaluwarsa,
      sisaHari: selisihHari(sekarang, k.tanggalKedaluwarsa),
    })),
  }
}

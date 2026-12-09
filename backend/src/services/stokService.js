import { prisma } from '../lib/prisma.js'

/**
 * Kantong dihitung sebagai STOK bila statusnya TERSEDIA dan belum kedaluwarsa.
 * Fungsi ini dipakai di semua tempat (dashboard, halaman stok, aksi penuhi)
 * supaya definisi "stok" selalu sama.
 */
export function syaratKantongTersedia(sekarang = new Date()) {
  return { status: 'TERSEDIA', tanggalKedaluwarsa: { gt: sekarang } }
}

export function statusStok(stok, minimum) {
  if (stok === 0) return 'KOSONG'
  return stok < minimum ? 'MENIPIS' : 'AMAN'
}

/** Stok per golongan darah: [{ id, kode, stokMinimum, stok, status }] */
export async function stokPerGolongan(db = prisma) {
  const [golongan, grup] = await Promise.all([
    db.golonganDarah.findMany({ orderBy: { id: 'asc' } }),
    db.kantong.groupBy({
      by: ['golonganId'],
      where: syaratKantongTersedia(),
      _count: { _all: true },
    }),
  ])

  const jumlahPerGolongan = new Map(grup.map((g) => [g.golonganId, g._count._all]))

  return golongan.map((g) => {
    const stok = jumlahPerGolongan.get(g.id) ?? 0
    return { id: g.id, kode: g.kode, stokMinimum: g.stokMinimum, stok, status: statusStok(stok, g.stokMinimum) }
  })
}

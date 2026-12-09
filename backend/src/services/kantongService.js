import { z } from 'zod'
import { prisma } from '../lib/prisma.js'
import { AppError, notFound } from '../lib/errors.js'
import { validate } from '../lib/validate.js'
import { buatKode, idDariKode, PREFIX } from '../lib/kode.js'
import { selisihHari } from '../lib/tanggal.js'

// KEDALUWARSA bukan kolom di database, tetapi status turunan:
// kantong TERSEDIA yang tanggal kedaluwarsanya sudah lewat.
const FILTER_STATUS = ['TERSEDIA', 'KEDALUWARSA', 'DIALOKASIKAN', 'TERPAKAI', 'DIMUSNAHKAN']

const URUTAN = {
  kedaluwarsa: [{ tanggalKedaluwarsa: 'asc' }, { id: 'asc' }],
  terbaru: [{ tanggalAmbil: 'desc' }, { id: 'desc' }],
}

const querySchema = z.object({
  q: z.string().trim().max(50).optional(),
  golonganId: z.coerce.number().int().positive().optional(),
  status: z.enum(FILTER_STATUS).optional(),
  sort: z.enum(Object.keys(URUTAN)).default('kedaluwarsa'),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
})

export function statusTampil(k, sekarang = new Date()) {
  if (k.status === 'TERSEDIA' && k.tanggalKedaluwarsa <= sekarang) return 'KEDALUWARSA'
  return k.status
}

export async function daftarKantong(queryMentah) {
  const query = validate(querySchema, queryMentah)
  const sekarang = new Date()
  const where = {}

  if (query.q) {
    const id = idDariKode(query.q, PREFIX.kantong)
    where.OR = [
      { donasi: { pendonor: { nama: { contains: query.q, mode: 'insensitive' } } } },
      ...(id ? [{ id }] : []),
    ]
  }
  if (query.golonganId) where.golonganId = query.golonganId
  if (query.status === 'TERSEDIA') Object.assign(where, { status: 'TERSEDIA', tanggalKedaluwarsa: { gt: sekarang } })
  else if (query.status === 'KEDALUWARSA') Object.assign(where, { status: 'TERSEDIA', tanggalKedaluwarsa: { lte: sekarang } })
  else if (query.status) where.status = query.status

  const [rows, total] = await Promise.all([
    prisma.kantong.findMany({
      where,
      include: {
        golongan: { select: { kode: true } },
        donasi: { select: { pendonor: { select: { id: true, nama: true } } } },
        alokasi: { select: { permintaanId: true }, orderBy: { dialokasikanPada: 'desc' }, take: 1 },
      },
      orderBy: URUTAN[query.sort],
      skip: (query.page - 1) * query.limit,
      take: query.limit,
    }),
    prisma.kantong.count({ where }),
  ])

  return {
    data: rows.map((k) => ({
      id: k.id,
      kode: buatKode(PREFIX.kantong, k.id),
      golongan: k.golongan.kode,
      volumeMl: k.volumeMl,
      tanggalAmbil: k.tanggalAmbil,
      tanggalKedaluwarsa: k.tanggalKedaluwarsa,
      sisaHari: selisihHari(sekarang, k.tanggalKedaluwarsa),
      status: statusTampil(k, sekarang),
      pendonor: k.donasi.pendonor.nama,
      permintaan: k.alokasi[0]
        ? { id: k.alokasi[0].permintaanId, kode: buatKode(PREFIX.permintaan, k.alokasi[0].permintaanId) }
        : null,
    })),
    meta: { page: query.page, limit: query.limit, total, totalPages: Math.max(1, Math.ceil(total / query.limit)) },
  }
}

/** Musnahkan kantong yang sudah kedaluwarsa (hanya jika masih TERSEDIA) */
export async function musnahkanKantong(id) {
  const k = await prisma.kantong.findUnique({ where: { id } })
  if (!k) throw notFound('Kantong tidak ditemukan')
  if (statusTampil(k) !== 'KEDALUWARSA') {
    throw new AppError(409, 'Hanya kantong yang sudah kedaluwarsa yang dapat dimusnahkan')
  }
  const hasil = await prisma.kantong.updateMany({ where: { id, status: 'TERSEDIA' }, data: { status: 'DIMUSNAHKAN' } })
  if (hasil.count === 0) throw new AppError(409, 'Status kantong baru saja berubah')
}

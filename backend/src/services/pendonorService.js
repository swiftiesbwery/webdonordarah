import { z } from 'zod'
import { prisma } from '../lib/prisma.js'
import { AppError, notFound } from '../lib/errors.js'
import { validate } from '../lib/validate.js'
import { buatKode, idDariKode, PREFIX } from '../lib/kode.js'
import { tambahHari, umur } from '../lib/tanggal.js'
import { JEDA_DONOR_HARI } from '../rules/konstanta.js'
import { statusTampil } from './kantongService.js'

/** Hitung kelayakan donor dari tanggal donasi terakhir yang tersimpan */
export function kelayakan(donasiTerakhir, sekarang = new Date()) {
  if (!donasiTerakhir) return { layakDonor: true, bisaDonorLagiPada: null }
  const bisaLagi = tambahHari(donasiTerakhir, JEDA_DONOR_HARI)
  return { layakDonor: bisaLagi <= sekarang, bisaDonorLagiPada: bisaLagi }
}

function bentuk(p) {
  const terakhir = p.donasi?.[0]?.tanggal ?? null
  return {
    id: p.id,
    kode: buatKode(PREFIX.pendonor, p.id),
    nama: p.nama,
    jenisKelamin: p.jenisKelamin,
    tanggalLahir: p.tanggalLahir,
    umur: umur(p.tanggalLahir),
    telepon: p.telepon,
    alamat: p.alamat,
    golonganId: p.golonganId,
    golongan: p.golongan.kode,
    jumlahDonasi: p._count?.donasi ?? 0,
    donasiTerakhir: terakhir,
    ...kelayakan(terakhir),
  }
}

const includeDaftar = {
  golongan: { select: { kode: true } },
  donasi: { select: { tanggal: true }, orderBy: { tanggal: 'desc' }, take: 1 },
  _count: { select: { donasi: true } },
}

const URUTAN = {
  nama: [{ nama: 'asc' }, { id: 'asc' }],
  terbaru: [{ createdAt: 'desc' }, { id: 'desc' }],
}

const daftarQuerySchema = z.object({
  q: z.string().trim().max(100).optional(),
  golonganId: z.coerce.number().int().positive().optional(),
  layak: z.enum(['ya', 'tidak']).optional(),
  sort: z.enum(Object.keys(URUTAN)).default('nama'),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
})

export async function daftarPendonor(queryMentah) {
  const query = validate(daftarQuerySchema, queryMentah)
  const where = {}
  if (query.q) {
    const id = idDariKode(query.q, PREFIX.pendonor)
    where.OR = [
      { nama: { contains: query.q, mode: 'insensitive' } },
      { telepon: { contains: query.q } },
      ...(id ? [{ id }] : []),
    ]
  }
  if (query.golonganId) where.golonganId = query.golonganId

  // "layak" = tidak punya donasi dalam 60 hari terakhir (dihitung di database)
  const batas = tambahHari(new Date(), -JEDA_DONOR_HARI)
  if (query.layak === 'ya') where.donasi = { none: { tanggal: { gt: batas } } }
  if (query.layak === 'tidak') where.donasi = { some: { tanggal: { gt: batas } } }

  const [rows, total] = await Promise.all([
    prisma.pendonor.findMany({
      where,
      include: includeDaftar,
      orderBy: URUTAN[query.sort],
      skip: (query.page - 1) * query.limit,
      take: query.limit,
    }),
    prisma.pendonor.count({ where }),
  ])

  return {
    data: rows.map(bentuk),
    meta: { page: query.page, limit: query.limit, total, totalPages: Math.max(1, Math.ceil(total / query.limit)) },
  }
}

export async function ambilPendonor(id) {
  const p = await prisma.pendonor.findUnique({
    where: { id },
    include: {
      golongan: { select: { kode: true } },
      _count: { select: { donasi: true } },
      donasi: { orderBy: { tanggal: 'desc' }, include: { kantong: true } },
    },
  })
  if (!p) throw notFound('Pendonor tidak ditemukan')
  return {
    ...bentuk(p),
    riwayatDonasi: p.donasi.map((d) => ({
      id: d.id,
      kode: buatKode(PREFIX.donasi, d.id),
      tanggal: d.tanggal,
      beratBadan: d.beratBadan,
      hemoglobin: d.hemoglobin,
      tekananDarah: d.tekananDarah,
      kantong: d.kantong ? { kode: buatKode(PREFIX.kantong, d.kantong.id), status: statusTampil(d.kantong) } : null,
    })),
  }
}

async function cekGolongan(golonganId) {
  const g = await prisma.golonganDarah.findUnique({ where: { id: golonganId } })
  if (!g) throw new AppError(400, 'Data tidak valid', { errors: { golonganId: 'Golongan darah tidak ditemukan' } })
}

async function cekTeleponUnik(telepon, kecualiId = null) {
  const ada = await prisma.pendonor.findUnique({ where: { telepon } })
  if (ada && ada.id !== kecualiId) {
    throw new AppError(409, 'Nomor telepon sudah terdaftar', {
      errors: { telepon: `Sudah dipakai pendonor ${buatKode(PREFIX.pendonor, ada.id)} (${ada.nama})` },
    })
  }
}

export async function buatPendonor(input) {
  await cekGolongan(input.golonganId)
  await cekTeleponUnik(input.telepon)
  const p = await prisma.pendonor.create({ data: input })
  return ambilPendonor(p.id)
}

export async function ubahPendonor(id, input) {
  const lama = await prisma.pendonor.findUnique({ where: { id }, include: { _count: { select: { donasi: true } } } })
  if (!lama) throw notFound('Pendonor tidak ditemukan')
  await cekGolongan(input.golonganId)
  await cekTeleponUnik(input.telepon, id)
  // Golongan tidak boleh diganti jika sudah ada kantong darah atas nama pendonor ini
  if (lama._count.donasi > 0 && lama.golonganId !== input.golonganId) {
    throw new AppError(409, 'Golongan darah tidak dapat diubah karena pendonor sudah memiliki riwayat donasi', {
      errors: { golonganId: 'Terkunci karena sudah ada riwayat donasi' },
    })
  }
  await prisma.pendonor.update({ where: { id }, data: input })
  return ambilPendonor(id)
}

export async function hapusPendonor(id) {
  const p = await prisma.pendonor.findUnique({ where: { id }, include: { _count: { select: { donasi: true } } } })
  if (!p) throw notFound('Pendonor tidak ditemukan')
  if (p._count.donasi > 0) {
    throw new AppError(409, 'Pendonor yang sudah memiliki riwayat donasi tidak dapat dihapus')
  }
  await prisma.pendonor.delete({ where: { id } })
}

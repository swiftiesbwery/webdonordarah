import { prisma } from '../lib/prisma.js'
import { AppError, notFound } from '../lib/errors.js'
import { buatKode, PREFIX } from '../lib/kode.js'
import { tambahHari, umur } from '../lib/tanggal.js'
import { JEDA_DONOR_HARI, MASA_SIMPAN_HARI, UMUR_MAKS_DONOR, UMUR_MIN_DONOR } from '../rules/konstanta.js'

const formatTanggal = (d) => new Date(d).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })

/**
 * Catat donasi: membuat Donasi + Kantong baru (stok bertambah) dalam satu transaksi.
 * ATURAN 2: cek jeda 60 hari & umur dari data tersimpan.
 * ATURAN 3: baris pendonor dikunci (SELECT ... FOR UPDATE) supaya klik "Simpan"
 * dua kali tidak menghasilkan dua donasi.
 */
export async function catatDonasi(input, petugasId) {
  const hasil = await prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM "Pendonor" WHERE id = ${input.pendonorId} FOR UPDATE`

    const pendonor = await tx.pendonor.findUnique({
      where: { id: input.pendonorId },
      include: { donasi: { orderBy: { tanggal: 'desc' }, take: 1 } },
    })
    if (!pendonor) throw notFound('Pendonor tidak ditemukan')

    const sekarang = new Date()
    const u = umur(pendonor.tanggalLahir, sekarang)
    if (u < UMUR_MIN_DONOR || u > UMUR_MAKS_DONOR) {
      throw new AppError(422, `Umur pendonor ${u} tahun. Donor hanya untuk usia ${UMUR_MIN_DONOR}–${UMUR_MAKS_DONOR} tahun.`)
    }

    const terakhir = pendonor.donasi[0]
    if (terakhir) {
      const bisaLagi = tambahHari(terakhir.tanggal, JEDA_DONOR_HARI)
      if (bisaLagi > sekarang) {
        throw new AppError(
          422,
          `Pendonor terakhir donor pada ${formatTanggal(terakhir.tanggal)}. Jeda minimal ${JEDA_DONOR_HARI} hari — bisa donor lagi mulai ${formatTanggal(bisaLagi)}.`,
          { bisaDonorLagiPada: bisaLagi },
        )
      }
    }

    const donasi = await tx.donasi.create({
      data: {
        pendonorId: pendonor.id,
        petugasId,
        tanggal: sekarang,
        beratBadan: input.beratBadan,
        hemoglobin: input.hemoglobin,
        tekananDarah: input.tekananDarah,
        catatan: input.catatan,
      },
    })

    const kantong = await tx.kantong.create({
      data: {
        donasiId: donasi.id,
        golonganId: pendonor.golonganId, // golongan kantong = golongan pendonor
        volumeMl: input.volumeMl,
        tanggalAmbil: sekarang,
        tanggalKedaluwarsa: tambahHari(sekarang, MASA_SIMPAN_HARI),
      },
      include: { golongan: true },
    })

    return { donasi, kantong, pendonor }
  })

  return {
    id: hasil.donasi.id,
    kode: buatKode(PREFIX.donasi, hasil.donasi.id),
    pendonor: hasil.pendonor.nama,
    kantong: {
      id: hasil.kantong.id,
      kode: buatKode(PREFIX.kantong, hasil.kantong.id),
      golongan: hasil.kantong.golongan.kode,
      volumeMl: hasil.kantong.volumeMl,
      tanggalKedaluwarsa: hasil.kantong.tanggalKedaluwarsa,
    },
  }
}

export async function donasiTerbaru(limit = 5) {
  const rows = await prisma.donasi.findMany({
    orderBy: [{ tanggal: 'desc' }, { id: 'desc' }],
    take: Math.min(Number(limit) || 5, 20),
    include: { pendonor: { include: { golongan: true } }, kantong: true, petugas: { select: { nama: true } } },
  })
  return rows.map((d) => ({
    id: d.id,
    kode: buatKode(PREFIX.donasi, d.id),
    tanggal: d.tanggal,
    pendonor: d.pendonor.nama,
    golongan: d.pendonor.golongan.kode,
    petugas: d.petugas?.nama ?? null,
    kantong: d.kantong ? buatKode(PREFIX.kantong, d.kantong.id) : null,
  }))
}

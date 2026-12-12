import { Router } from 'express'
import { parseId, validate } from '../lib/validate.js'
import { permintaanSchema, tolakSchema } from '../schemas/index.js'
import { loginOpsional, wajibLogin } from '../middleware/auth.js'
import * as service from '../services/permintaanService.js'

const router = Router()

// GET /api/permintaan?q=&status=&golonganId=&bulan=2026-12&sort=terbaru&page=1&limit=8
router.get('/', wajibLogin, async (req, res) => {
  res.json(await service.daftarPermintaan(req.query))
})

// GET /api/permintaan/peringatan-urgent -> stok yang kurang/menipis untuk permintaan urgent aktif
// (harus ditaruh SEBELUM '/:id' supaya tidak dianggap sebagai id)
router.get('/peringatan-urgent', wajibLogin, async (req, res) => {
  res.json(await service.peringatanUrgent())
})

// GET /api/permintaan/:id
router.get('/:id', wajibLogin, async (req, res) => {
  res.json(await service.ambilPermintaan(parseId(req.params.id)))
})

// POST /api/permintaan  (boleh tanpa login: diajukan RS / keluarga pasien)
router.post('/', loginOpsional, async (req, res) => {
  const input = validate(permintaanSchema, req.body)
  const data = await service.buatPermintaan(input, req.petugas?.id ?? null)
  res.status(201).json({ message: `Permintaan ${data.kode} berhasil diajukan`, data })
})

// PUT /api/permintaan/:id  (hanya saat DIAJUKAN)
router.put('/:id', wajibLogin, async (req, res) => {
  const input = validate(permintaanSchema, req.body)
  const data = await service.ubahPermintaan(parseId(req.params.id), input)
  res.json({ message: `Permintaan ${data.kode} berhasil diperbarui`, data })
})

// DELETE /api/permintaan/:id  (hanya saat DIAJUKAN)
router.delete('/:id', wajibLogin, async (req, res) => {
  await service.hapusPermintaan(parseId(req.params.id))
  res.json({ message: 'Permintaan berhasil dihapus' })
})

// ----- Aksi perpindahan status -----

router.post('/:id/verifikasi', wajibLogin, async (req, res) => {
  const data = await service.verifikasiPermintaan(parseId(req.params.id), req.petugas.id)
  res.json({ message: `Permintaan ${data.kode} telah diverifikasi`, data })
})

router.post('/:id/tolak', wajibLogin, async (req, res) => {
  const { alasan } = validate(tolakSchema, req.body)
  const data = await service.tolakPermintaan(parseId(req.params.id), alasan, req.petugas.id)
  res.json({ message: `Permintaan ${data.kode} ditolak`, data })
})

router.post('/:id/penuhi', wajibLogin, async (req, res) => {
  const data = await service.penuhiPermintaan(parseId(req.params.id), req.petugas.id)
  res.json({ message: `Permintaan ${data.kode} dipenuhi — ${data.alokasi.length} kantong dialokasikan`, data })
})

router.post('/:id/selesaikan', wajibLogin, async (req, res) => {
  const data = await service.selesaikanPermintaan(parseId(req.params.id), req.petugas.id)
  res.json({ message: `Permintaan ${data.kode} selesai`, data })
})

export default router

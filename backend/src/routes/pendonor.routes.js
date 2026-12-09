import { Router } from 'express'
import { parseId, validate } from '../lib/validate.js'
import { pendonorSchema } from '../schemas/index.js'
import { wajibLogin } from '../middleware/auth.js'
import * as service from '../services/pendonorService.js'

const router = Router()
router.use(wajibLogin)

router.get('/', async (req, res) => res.json(await service.daftarPendonor(req.query)))

router.get('/:id', async (req, res) => res.json(await service.ambilPendonor(parseId(req.params.id))))

router.post('/', async (req, res) => {
  const data = await service.buatPendonor(validate(pendonorSchema, req.body))
  res.status(201).json({ message: `Pendonor ${data.nama} berhasil ditambahkan`, data })
})

router.put('/:id', async (req, res) => {
  const data = await service.ubahPendonor(parseId(req.params.id), validate(pendonorSchema, req.body))
  res.json({ message: `Data ${data.nama} berhasil diperbarui`, data })
})

router.delete('/:id', async (req, res) => {
  await service.hapusPendonor(parseId(req.params.id))
  res.json({ message: 'Pendonor berhasil dihapus' })
})

export default router

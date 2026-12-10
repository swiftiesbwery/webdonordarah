import { Router } from 'express'
import { validate } from '../lib/validate.js'
import { donasiSchema } from '../schemas/index.js'
import { wajibLogin } from '../middleware/auth.js'
import { catatDonasi, donasiTerbaru } from '../services/donasiService.js'

const router = Router()
router.use(wajibLogin)

// GET /api/donasi?limit=5
router.get('/', async (req, res) => res.json(await donasiTerbaru(req.query.limit)))

// POST /api/donasi
router.post('/', async (req, res) => {
  const data = await catatDonasi(validate(donasiSchema, req.body), req.petugas.id)
  res.status(201).json({ message: `Donasi tercatat. Kantong ${data.kantong.kode} (${data.kantong.golongan}) masuk stok.`, data })
})

export default router

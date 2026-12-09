import { Router } from 'express'
import { parseId } from '../lib/validate.js'
import { wajibLogin } from '../middleware/auth.js'
import { daftarKantong, musnahkanKantong } from '../services/kantongService.js'

const router = Router()
router.use(wajibLogin)

// GET /api/kantong?q=&golonganId=&status=&sort=&page=
router.get('/', async (req, res) => res.json(await daftarKantong(req.query)))

// POST /api/kantong/:id/musnahkan
router.post('/:id/musnahkan', async (req, res) => {
  await musnahkanKantong(parseId(req.params.id))
  res.json({ message: 'Kantong ditandai dimusnahkan' })
})

export default router

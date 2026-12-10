import { Router } from 'express'
import bcrypt from 'bcryptjs'
import { prisma } from '../lib/prisma.js'
import { AppError } from '../lib/errors.js'
import { validate } from '../lib/validate.js'
import { loginSchema } from '../schemas/index.js'
import { buatToken, wajibLogin } from '../middleware/auth.js'

const router = Router()

// POST /api/auth/login
router.post('/login', async (req, res) => {
  const { email, password } = validate(loginSchema, req.body)
  const petugas = await prisma.petugas.findUnique({ where: { email } })
  const cocok = petugas && (await bcrypt.compare(password, petugas.password))
  if (!cocok) throw new AppError(401, 'Email atau password salah')

  res.json({
    token: buatToken(petugas),
    petugas: { id: petugas.id, nama: petugas.nama, email: petugas.email },
  })
})

// GET /api/auth/me
router.get('/me', wajibLogin, async (req, res) => {
  const petugas = await prisma.petugas.findUnique({
    where: { id: req.petugas.id },
    select: { id: true, nama: true, email: true },
  })
  if (!petugas) throw new AppError(401, 'Sesi tidak valid')
  res.json(petugas)
})

export default router

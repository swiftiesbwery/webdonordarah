// Data master untuk dropdown + ringkasan stok publik (tanpa login)
import { Router } from 'express'
import { prisma } from '../lib/prisma.js'
import { stokPerGolongan } from '../services/stokService.js'

const router = Router()

// GET /api/golongan  -> dropdown golongan darah (sekaligus stok terkini)
router.get('/golongan', async (req, res) => {
  res.json(await stokPerGolongan())
})

// GET /api/rumah-sakit  -> dropdown rumah sakit tujuan
router.get('/rumah-sakit', async (req, res) => {
  res.json(await prisma.rumahSakit.findMany({ orderBy: { nama: 'asc' } }))
})

// GET /api/stok/ringkasan -> dipakai halaman beranda publik
router.get('/stok/ringkasan', async (req, res) => {
  const stok = await stokPerGolongan()
  res.json({
    diperbaruiPada: new Date(),
    total: stok.reduce((t, g) => t + g.stok, 0),
    golongan: stok,
  })
})

export default router

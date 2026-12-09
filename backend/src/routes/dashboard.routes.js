import { Router } from 'express'
import { wajibLogin } from '../middleware/auth.js'
import { ringkasanDashboard } from '../services/dashboardService.js'

const router = Router()

// GET /api/dashboard
router.get('/', wajibLogin, async (req, res) => res.json(await ringkasanDashboard()))

export default router

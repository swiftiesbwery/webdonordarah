import express from 'express'
import cors from 'cors'
import { errorHandler, routeNotFound } from './lib/errors.js'
import authRoutes from './routes/auth.routes.js'
import masterRoutes from './routes/master.routes.js'
import permintaanRoutes from './routes/permintaan.routes.js'
import pendonorRoutes from './routes/pendonor.routes.js'
import donasiRoutes from './routes/donasi.routes.js'
import kantongRoutes from './routes/kantong.routes.js'
import dashboardRoutes from './routes/dashboard.routes.js'

const app = express()

app.use(cors({ origin: process.env.FRONTEND_URL || 'http://localhost:5173' }))
app.use(express.json())

app.get('/api/health', (req, res) => res.json({ status: 'ok', waktu: new Date() }))

app.use('/api/auth', authRoutes)
app.use('/api', masterRoutes) // /api/golongan, /api/rumah-sakit, /api/stok/ringkasan
app.use('/api/permintaan', permintaanRoutes)
app.use('/api/pendonor', pendonorRoutes)
app.use('/api/donasi', donasiRoutes)
app.use('/api/kantong', kantongRoutes)
app.use('/api/dashboard', dashboardRoutes)

app.use(routeNotFound)
app.use(errorHandler)

export default app

import jwt from 'jsonwebtoken'
import { AppError } from '../lib/errors.js'

const SECRET = () => process.env.JWT_SECRET || 'rahasia-dev'

export function buatToken(petugas) {
  return jwt.sign({ id: petugas.id, nama: petugas.nama }, SECRET(), { expiresIn: '8h' })
}

function bacaToken(req) {
  const header = req.headers.authorization || ''
  const [jenis, token] = header.split(' ')
  if (jenis !== 'Bearer' || !token) return null
  try {
    return jwt.verify(token, SECRET())
  } catch {
    return null
  }
}

/** Wajib login (petugas UDD) */
export function wajibLogin(req, res, next) {
  const petugas = bacaToken(req)
  if (!petugas) throw new AppError(401, 'Silakan masuk sebagai petugas terlebih dahulu')
  req.petugas = petugas
  next()
}

/** Boleh tanpa login, tetapi jika ada token, petugas dikenali (misal: form permintaan publik) */
export function loginOpsional(req, res, next) {
  req.petugas = bacaToken(req)
  next()
}

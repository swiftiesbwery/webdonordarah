import { z } from 'zod'
import { AppError } from './errors.js'

// Pesan bawaan zod dalam Bahasa Indonesia
z.config(z.locales.id())

/**
 * Validasi data dengan schema zod.
 * Jika gagal -> lempar 400 berisi { errors: { namaField: 'pesan' } }
 * sehingga frontend bisa menampilkan pesan di bawah input yang tepat.
 */
export function validate(schema, data) {
  const hasil = schema.safeParse(data)
  if (!hasil.success) {
    const errors = {}
    for (const issue of hasil.error.issues) {
      const key = issue.path.join('.') || '_form'
      if (!errors[key]) errors[key] = issue.message
    }
    throw new AppError(400, 'Data tidak valid. Periksa kembali isian formulir.', { errors })
  }
  return hasil.data
}

// Ambil :id dari URL dan pastikan berupa angka positif
export function parseId(nilai) {
  const id = Number(nilai)
  if (!Number.isInteger(id) || id <= 0) throw new AppError(400, 'ID tidak valid')
  return id
}

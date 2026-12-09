// Error yang "disengaja" dari aturan bisnis. status = HTTP status code.
export class AppError extends Error {
  constructor(status, message, extra = {}) {
    super(message)
    this.status = status
    this.extra = extra // misal { errors: {...} } atau { kekurangan: [...] }
  }
}

export const notFound = (pesan = 'Data tidak ditemukan') => new AppError(404, pesan)

// Middleware 404 untuk route yang tidak ada
export function routeNotFound(req, res) {
  res.status(404).json({ message: `Endpoint ${req.method} ${req.originalUrl} tidak ditemukan` })
}

// Middleware error terpusat. Express 5 otomatis meneruskan error dari handler async ke sini.
// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  if (err instanceof AppError) {
    return res.status(err.status).json({ message: err.message, ...err.extra })
  }

  // Error bawaan Prisma yang umum
  if (err.code === 'P2002') {
    const kolom = err.meta?.target ?? err.meta?.driverAdapterError?.cause?.constraint?.fields ?? []
    return res.status(409).json({ message: `Data dengan ${[].concat(kolom).join(', ') || 'nilai tersebut'} sudah ada` })
  }
  if (err.code === 'P2025') return res.status(404).json({ message: 'Data tidak ditemukan' })
  if (err.code === 'P2003') return res.status(409).json({ message: 'Data masih dipakai oleh data lain' })

  // JSON body rusak
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ message: 'Format JSON tidak valid' })
  }

  console.error(err)
  res.status(500).json({ message: 'Terjadi kesalahan pada server' })
}

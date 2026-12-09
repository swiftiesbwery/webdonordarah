// Satu instance PrismaClient untuk seluruh aplikasi.
// Prisma 7 memakai "driver adapter": koneksi ke PostgreSQL lewat paket `pg`.
import { PrismaClient } from '@prisma/client'
import { PrismaPg } from '@prisma/adapter-pg'

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL })

export const prisma = new PrismaClient({ adapter })

// Konfigurasi Prisma 7: lokasi schema, folder migrasi, perintah seed, dan URL database.
import 'dotenv/config'
import dotenv from 'dotenv'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineConfig, env } from 'prisma/config'

dotenv.config({ path: resolve(dirname(fileURLToPath(import.meta.url)), '../.env.local') })

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
    seed: 'node prisma/seed.js',
  },
  datasource: {
    url: process.env.DATABASE_URL_UNPOOLED || env('DATABASE_URL'),
  },
})

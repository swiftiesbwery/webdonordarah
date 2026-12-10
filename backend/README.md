# DarahKita — Backend (Express + Prisma + PostgreSQL)

Dokumentasi lengkap (analisis, ERD, aturan bisnis, bukti uji): lihat README utama proyek.

```bash
# Dari root proyek, deploy Neon untuk mengisi .env.local
neon deploy
cd backend
npm install
npm run db:deploy         # buat tabel di Neon (memakai URL unpooled untuk migrasi)
npm run db:seed           # data awal
npm run dev               # http://localhost:3000/api
npm run test:api          # uji skenario (server harus berjalan, data baru di-seed)
```

API membaca `DATABASE_URL` Neon yang pooled dari `.env.local` di root proyek. `prisma.config.js` memakai `DATABASE_URL_UNPOOLED` untuk migrasi jika tersedia.

Akun demo: `dewi@darahkita.test` / `password123`

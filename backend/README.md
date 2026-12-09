# DarahKita — Backend (Express + Prisma + PostgreSQL)

Dokumentasi lengkap (analisis, ERD, aturan bisnis, bukti uji): lihat README utama proyek.

```bash
cp .env.example .env      # isi DATABASE_URL (PostgreSQL lokal / Neon) dan JWT_SECRET
npm install
npx prisma migrate dev    # buat tabel
npx prisma db seed        # data awal
npm run dev               # http://localhost:3000/api
npm run test:api          # uji skenario (server harus berjalan, data baru di-seed)
```

Akun demo: `dewi@darahkita.test` / `password123`

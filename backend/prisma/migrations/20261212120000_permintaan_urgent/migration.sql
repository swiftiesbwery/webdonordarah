-- Tambah penanda urgent pada permintaan (data lama otomatis false)
ALTER TABLE "Permintaan" ADD COLUMN "urgent" BOOLEAN NOT NULL DEFAULT false;

-- Index untuk mengurutkan antrian: urgent dulu, lalu tanggal
CREATE INDEX "Permintaan_urgent_createdAt_idx" ON "Permintaan"("urgent", "createdAt");

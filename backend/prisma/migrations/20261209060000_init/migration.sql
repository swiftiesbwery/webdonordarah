-- CreateEnum
CREATE TYPE "StatusPermintaan" AS ENUM ('DIAJUKAN', 'DIVERIFIKASI', 'DIPENUHI', 'SELESAI', 'DITOLAK');

-- CreateEnum
CREATE TYPE "StatusKantong" AS ENUM ('TERSEDIA', 'DIALOKASIKAN', 'TERPAKAI', 'DIMUSNAHKAN');

-- CreateEnum
CREATE TYPE "JenisKelamin" AS ENUM ('L', 'P');

-- CreateTable
CREATE TABLE "Petugas" (
    "id" SERIAL NOT NULL,
    "nama" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "password" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Petugas_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "GolonganDarah" (
    "id" SERIAL NOT NULL,
    "kode" TEXT NOT NULL,
    "stokMinimum" INTEGER NOT NULL DEFAULT 10,

    CONSTRAINT "GolonganDarah_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RumahSakit" (
    "id" SERIAL NOT NULL,
    "nama" TEXT NOT NULL,
    "alamat" TEXT,
    "telepon" TEXT,

    CONSTRAINT "RumahSakit_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Pendonor" (
    "id" SERIAL NOT NULL,
    "nama" TEXT NOT NULL,
    "jenisKelamin" "JenisKelamin" NOT NULL,
    "tanggalLahir" DATE NOT NULL,
    "telepon" TEXT NOT NULL,
    "alamat" TEXT,
    "golonganId" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Pendonor_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Donasi" (
    "id" SERIAL NOT NULL,
    "pendonorId" INTEGER NOT NULL,
    "petugasId" INTEGER,
    "tanggal" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "beratBadan" INTEGER NOT NULL,
    "hemoglobin" DOUBLE PRECISION NOT NULL,
    "tekananDarah" TEXT NOT NULL,
    "catatan" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Donasi_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Kantong" (
    "id" SERIAL NOT NULL,
    "donasiId" INTEGER NOT NULL,
    "golonganId" INTEGER NOT NULL,
    "volumeMl" INTEGER NOT NULL DEFAULT 350,
    "tanggalAmbil" TIMESTAMP(3) NOT NULL,
    "tanggalKedaluwarsa" TIMESTAMP(3) NOT NULL,
    "status" "StatusKantong" NOT NULL DEFAULT 'TERSEDIA',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Kantong_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Permintaan" (
    "id" SERIAL NOT NULL,
    "namaPemohon" TEXT NOT NULL,
    "kontak" TEXT NOT NULL,
    "rumahSakitId" INTEGER NOT NULL,
    "dibutuhkanSebelum" DATE NOT NULL,
    "catatan" TEXT,
    "status" "StatusPermintaan" NOT NULL DEFAULT 'DIAJUKAN',
    "alasanTolak" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Permintaan_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DetailPermintaan" (
    "id" SERIAL NOT NULL,
    "permintaanId" INTEGER NOT NULL,
    "golonganId" INTEGER NOT NULL,
    "jumlah" INTEGER NOT NULL,

    CONSTRAINT "DetailPermintaan_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AlokasiKantong" (
    "permintaanId" INTEGER NOT NULL,
    "kantongId" INTEGER NOT NULL,
    "dialokasikanPada" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AlokasiKantong_pkey" PRIMARY KEY ("permintaanId","kantongId")
);

-- CreateTable
CREATE TABLE "LogStatus" (
    "id" SERIAL NOT NULL,
    "permintaanId" INTEGER NOT NULL,
    "dariStatus" "StatusPermintaan",
    "keStatus" "StatusPermintaan" NOT NULL,
    "keterangan" TEXT,
    "petugasId" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "LogStatus_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Petugas_email_key" ON "Petugas"("email");

-- CreateIndex
CREATE UNIQUE INDEX "GolonganDarah_kode_key" ON "GolonganDarah"("kode");

-- CreateIndex
CREATE UNIQUE INDEX "RumahSakit_nama_key" ON "RumahSakit"("nama");

-- CreateIndex
CREATE UNIQUE INDEX "Pendonor_telepon_key" ON "Pendonor"("telepon");

-- CreateIndex
CREATE INDEX "Donasi_pendonorId_tanggal_idx" ON "Donasi"("pendonorId", "tanggal");

-- CreateIndex
CREATE UNIQUE INDEX "Kantong_donasiId_key" ON "Kantong"("donasiId");

-- CreateIndex
CREATE INDEX "Kantong_golonganId_status_tanggalKedaluwarsa_idx" ON "Kantong"("golonganId", "status", "tanggalKedaluwarsa");

-- CreateIndex
CREATE INDEX "Permintaan_status_idx" ON "Permintaan"("status");

-- CreateIndex
CREATE INDEX "Permintaan_createdAt_idx" ON "Permintaan"("createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "DetailPermintaan_permintaanId_golonganId_key" ON "DetailPermintaan"("permintaanId", "golonganId");

-- CreateIndex
CREATE INDEX "LogStatus_permintaanId_idx" ON "LogStatus"("permintaanId");

-- AddForeignKey
ALTER TABLE "Pendonor" ADD CONSTRAINT "Pendonor_golonganId_fkey" FOREIGN KEY ("golonganId") REFERENCES "GolonganDarah"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Donasi" ADD CONSTRAINT "Donasi_pendonorId_fkey" FOREIGN KEY ("pendonorId") REFERENCES "Pendonor"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Donasi" ADD CONSTRAINT "Donasi_petugasId_fkey" FOREIGN KEY ("petugasId") REFERENCES "Petugas"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Kantong" ADD CONSTRAINT "Kantong_donasiId_fkey" FOREIGN KEY ("donasiId") REFERENCES "Donasi"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Kantong" ADD CONSTRAINT "Kantong_golonganId_fkey" FOREIGN KEY ("golonganId") REFERENCES "GolonganDarah"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Permintaan" ADD CONSTRAINT "Permintaan_rumahSakitId_fkey" FOREIGN KEY ("rumahSakitId") REFERENCES "RumahSakit"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DetailPermintaan" ADD CONSTRAINT "DetailPermintaan_permintaanId_fkey" FOREIGN KEY ("permintaanId") REFERENCES "Permintaan"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DetailPermintaan" ADD CONSTRAINT "DetailPermintaan_golonganId_fkey" FOREIGN KEY ("golonganId") REFERENCES "GolonganDarah"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AlokasiKantong" ADD CONSTRAINT "AlokasiKantong_permintaanId_fkey" FOREIGN KEY ("permintaanId") REFERENCES "Permintaan"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AlokasiKantong" ADD CONSTRAINT "AlokasiKantong_kantongId_fkey" FOREIGN KEY ("kantongId") REFERENCES "Kantong"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LogStatus" ADD CONSTRAINT "LogStatus_permintaanId_fkey" FOREIGN KEY ("permintaanId") REFERENCES "Permintaan"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LogStatus" ADD CONSTRAINT "LogStatus_petugasId_fkey" FOREIGN KEY ("petugasId") REFERENCES "Petugas"("id") ON DELETE SET NULL ON UPDATE CASCADE;

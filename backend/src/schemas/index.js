// Schema validasi input (zod). Pesan error dikirim ke frontend per field.
import { z } from 'zod'
import { MAKS_KANTONG_PER_GOLONGAN } from '../rules/konstanta.js'
import { awalHari } from '../lib/tanggal.js'

const teks = (label, min = 1, max = 120) =>
  z
    .string({ error: `${label} wajib diisi` })
    .trim()
    .min(min, min === 1 ? `${label} wajib diisi` : `${label} minimal ${min} karakter`)
    .max(max, `${label} maksimal ${max} karakter`)

const teksOpsional = (max = 500) =>
  z
    .string()
    .trim()
    .max(max, `Maksimal ${max} karakter`)
    .optional()
    .nullable()
    .transform((v) => (v ? v : null))

const telepon = z
  .string({ error: 'Nomor telepon wajib diisi' })
  .trim()
  .regex(/^(\+62|0)8[0-9]{7,12}$/, 'Nomor telepon tidak valid (contoh: 081234567890)')

const idWajib = (label) =>
  z.coerce.number({ error: `${label} wajib dipilih` }).int().positive(`${label} wajib dipilih`)

const tanggal = (label) =>
  z
    .string({ error: `${label} wajib diisi` })
    .regex(/^\d{4}-\d{2}-\d{2}$/, `${label} wajib diisi`)
    // disimpan sebagai tengah malam UTC agar kolom DATE tidak bergeser sehari (WIB = UTC+7)
    .transform((v) => new Date(`${v}T00:00:00Z`))

export const loginSchema = z.object({
  email: z.string({ error: 'Email wajib diisi' }).trim().email('Format email tidak valid'),
  password: z.string({ error: 'Password wajib diisi' }).min(1, 'Password wajib diisi'),
})

export const permintaanSchema = z
  .object({
    namaPemohon: teks('Nama pemohon', 3),
    kontak: telepon,
    rumahSakitId: idWajib('Rumah sakit'),
    dibutuhkanSebelum: tanggal('Tanggal dibutuhkan').refine((d) => d >= awalHari(), {
      message: 'Tanggal dibutuhkan tidak boleh di masa lalu',
    }),
    catatan: teksOpsional(),
    // centang "Urgent" di formulir; tidak dikirim = bukan urgent
    urgent: z.boolean({ error: 'Pilihan urgent tidak valid' }).default(false),
    detail: z
      .array(
        z.object({
          golonganId: idWajib('Golongan darah'),
          jumlah: z.coerce
            .number({ error: 'Jumlah wajib diisi' })
            .int('Jumlah harus bilangan bulat')
            .min(1, 'Minimal 1 kantong')
            .max(MAKS_KANTONG_PER_GOLONGAN, `Maksimal ${MAKS_KANTONG_PER_GOLONGAN} kantong per golongan`),
        }),
        { error: 'Kebutuhan darah wajib diisi' },
      )
      .min(1, 'Tambahkan minimal satu golongan darah')
      .max(8, 'Maksimal 8 golongan darah'),
  })
  .superRefine((data, ctx) => {
    // Golongan yang sama tidak boleh muncul dua kali dalam satu permintaan
    const terlihat = new Set()
    data.detail.forEach((d, i) => {
      if (terlihat.has(d.golonganId)) {
        ctx.addIssue({ code: 'custom', path: ['detail', i, 'golonganId'], message: 'Golongan ini sudah dipilih' })
      }
      terlihat.add(d.golonganId)
    })
  })

export const tolakSchema = z.object({
  alasan: teks('Alasan penolakan', 5, 300),
})

export const pendonorSchema = z.object({
  nama: teks('Nama', 3),
  jenisKelamin: z.enum(['L', 'P'], { error: 'Jenis kelamin wajib dipilih' }),
  tanggalLahir: tanggal('Tanggal lahir'),
  telepon,
  alamat: teksOpsional(200),
  golonganId: idWajib('Golongan darah'),
})

export const donasiSchema = z.object({
  pendonorId: idWajib('Pendonor'),
  beratBadan: z.coerce
    .number({ error: 'Berat badan wajib diisi' })
    .int('Berat badan harus bilangan bulat')
    .min(45, 'Berat badan minimal 45 kg untuk donor')
    .max(200, 'Berat badan tidak wajar'),
  hemoglobin: z.coerce
    .number({ error: 'Hemoglobin wajib diisi' })
    .min(12.5, 'Hb minimal 12,5 g/dL untuk donor')
    .max(17, 'Hb maksimal 17 g/dL untuk donor'),
  tekananDarah: z
    .string({ error: 'Tekanan darah wajib diisi' })
    .trim()
    .regex(/^\d{2,3}\/\d{2,3}$/, 'Format tekanan darah: 120/80'),
  volumeMl: z.coerce.number().refine((v) => [350, 450].includes(v), 'Volume harus 350 atau 450 ml'),
  catatan: teksOpsional(),
})

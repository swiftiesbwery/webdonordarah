import { useEffect, useState } from 'react'
import { api } from '../lib/api.js'
import { keInputTanggal } from '../lib/format.js'
import Field, { kelasInput } from './Field.jsx'
import Icon from './Icon.jsx'
import { ErrorAlert, Loading } from './StateViews.jsx'

const KOSONG = {
  namaPemohon: '',
  kontak: '',
  rumahSakitId: '',
  dibutuhkanSebelum: '',
  catatan: '',
  urgent: false,
  detail: [{ golonganId: '', jumlah: 1 }],
}

/**
 * Formulir permintaan darah — dipakai di halaman publik (/ajukan) dan halaman petugas
 * (/permintaan/baru, /permintaan/:id/ubah).
 * Validasi dilakukan di backend; pesan error per field ditampilkan di bawah input.
 */
export default function PermintaanForm({ nilaiAwal, onSubmit, labelSubmit = 'Kirim Permintaan', onBatal }) {
  const [form, setForm] = useState(nilaiAwal ?? KOSONG)
  const [opsi, setOpsi] = useState({ golongan: [], rumahSakit: [] })
  const [memuatOpsi, setMemuatOpsi] = useState(true)
  const [errorOpsi, setErrorOpsi] = useState(null)
  const [errors, setErrors] = useState({})
  const [pesanError, setPesanError] = useState('')
  const [mengirim, setMengirim] = useState(false)

  // Pilihan dropdown diambil dari backend
  useEffect(() => {
    let aktif = true
    Promise.all([api('/golongan'), api('/rumah-sakit')])
      .then(([golongan, rumahSakit]) => aktif && setOpsi({ golongan, rumahSakit }))
      .catch((e) => aktif && setErrorOpsi(e))
      .finally(() => aktif && setMemuatOpsi(false))
    return () => {
      aktif = false
    }
  }, [])

  const ubah = (field) => (e) => setForm({ ...form, [field]: e.target.value })

  function ubahDetail(i, field, nilai) {
    const detail = form.detail.map((d, idx) => (idx === i ? { ...d, [field]: nilai } : d))
    setForm({ ...form, detail })
  }
  const tambahBaris = () => setForm({ ...form, detail: [...form.detail, { golonganId: '', jumlah: 1 }] })
  const hapusBaris = (i) => setForm({ ...form, detail: form.detail.filter((_, idx) => idx !== i) })

  async function kirim(e) {
    e.preventDefault()
    setMengirim(true)
    setErrors({})
    setPesanError('')
    try {
      await onSubmit({
        ...form,
        urgent: Boolean(form.urgent),
        rumahSakitId: form.rumahSakitId ? Number(form.rumahSakitId) : undefined,
        detail: form.detail.map((d) => ({ golonganId: d.golonganId ? Number(d.golonganId) : undefined, jumlah: d.jumlah })),
      })
    } catch (err) {
      setErrors(err.errors ?? {})
      setPesanError(err.message)
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } finally {
      setMengirim(false)
    }
  }

  if (memuatOpsi) return <Loading teks="Memuat pilihan formulir..." />
  if (errorOpsi) return <ErrorAlert error={errorOpsi} onRetry={() => window.location.reload()} />

  const stokGolongan = (id) => opsi.golongan.find((g) => g.id === Number(id))

  return (
    <form onSubmit={kirim} noValidate className="space-y-6">
      {pesanError && <ErrorAlert error={pesanError} judul="Permintaan belum tersimpan" />}

      <section className="kartu space-y-5 p-6">
        <h2 className="text-lg font-bold">Data pemohon</h2>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Nama pemohon" error={errors.namaPemohon} hint="Contoh: Keluarga pasien (Bu Rina)">
            <input className={kelasInput(errors.namaPemohon)} value={form.namaPemohon} onChange={ubah('namaPemohon')} />
          </Field>
          <Field label="Nomor kontak" error={errors.kontak}>
            <input className={kelasInput(errors.kontak)} value={form.kontak} onChange={ubah('kontak')} placeholder="081234567890" inputMode="tel" />
          </Field>
          <Field label="Rumah sakit tujuan" error={errors.rumahSakitId}>
            <select className={kelasInput(errors.rumahSakitId)} value={form.rumahSakitId} onChange={ubah('rumahSakitId')}>
              <option value="">Pilih rumah sakit</option>
              {opsi.rumahSakit.map((rs) => (
                <option key={rs.id} value={rs.id}>
                  {rs.nama}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Dibutuhkan sebelum" error={errors.dibutuhkanSebelum}>
            <input
              type="date"
              className={kelasInput(errors.dibutuhkanSebelum)}
              value={form.dibutuhkanSebelum}
              min={keInputTanggal(new Date())}
              onChange={ubah('dibutuhkanSebelum')}
            />
          </Field>
        </div>
        <div className="grid gap-5 md:grid-cols-[minmax(0,300px)_1fr]">
          <label
            className={`flex cursor-pointer items-start gap-3 rounded-xl border-2 p-4 transition ${
              form.urgent ? 'border-darah-700 bg-darah-700 text-white' : 'border-darah-300 bg-darah-50 hover:border-darah-500'
            }`}
          >
            <input
              type="checkbox"
              className="mt-1 size-5 shrink-0 accent-white"
              checked={Boolean(form.urgent)}
              onChange={(e) => setForm({ ...form, urgent: e.target.checked })}
            />
            <span>
              <span className="block text-lg leading-tight font-bold">Urgent</span>
              <span className={`mt-1 block text-[13px] leading-snug ${form.urgent ? 'text-white/90' : 'text-stone-600'}`}>
                Darurat: darah dibutuhkan hari ini atau besok (H-0 sampai H-1). Permintaan didahulukan di antrian petugas.
              </span>
            </span>
          </label>
          <Field label="Catatan (opsional)" error={errors.catatan}>
            <textarea rows={3} className={kelasInput(errors.catatan)} value={form.catatan ?? ''} onChange={ubah('catatan')} placeholder="Misal: pasien operasi besok pagi" />
          </Field>
        </div>
      </section>

      <section className="kartu space-y-4 p-6">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold">Kebutuhan darah</h2>
          <button type="button" onClick={tambahBaris} disabled={form.detail.length >= 8} className="tombol-hantu text-darah-700 hover:bg-darah-50">
            <Icon name="plus" className="size-4" /> Tambah golongan
          </button>
        </div>
        {errors.detail && <p className="text-[13px] font-medium text-darah-700">{errors.detail}</p>}

        {form.detail.length === 0 && (
          <p className="rounded-xl bg-stone-50 p-4 text-center text-sm text-stone-500">Belum ada golongan darah. Klik “Tambah golongan”.</p>
        )}

        {form.detail.map((d, i) => {
          const info = stokGolongan(d.golonganId)
          return (
            <div key={i} className="grid items-start gap-3 rounded-xl bg-darah-50/50 p-4 sm:grid-cols-[1fr_140px_auto]">
              <Field
                label="Golongan darah"
                error={errors[`detail.${i}.golonganId`]}
                hint={info ? `Stok tersedia saat ini: ${info.stok} kantong` : undefined}
              >
                <select className={kelasInput(errors[`detail.${i}.golonganId`])} value={d.golonganId} onChange={(e) => ubahDetail(i, 'golonganId', e.target.value)}>
                  <option value="">Pilih golongan</option>
                  {opsi.golongan.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.kode}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Jumlah kantong" error={errors[`detail.${i}.jumlah`]}>
                <input
                  type="number"
                  min={1}
                  className={kelasInput(errors[`detail.${i}.jumlah`])}
                  value={d.jumlah}
                  onChange={(e) => ubahDetail(i, 'jumlah', e.target.value)}
                />
              </Field>
              <button
                type="button"
                onClick={() => hapusBaris(i)}
                className="mt-7 grid size-11 place-items-center rounded-xl text-stone-400 transition hover:bg-darah-100 hover:text-darah-700"
                aria-label="Hapus baris"
              >
                <Icon name="trash" className="size-5" />
              </button>
            </div>
          )
        })}
      </section>

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        {onBatal && (
          <button type="button" onClick={onBatal} className="tombol-garis border-stone-300 text-stone-700 hover:bg-stone-50">
            Batal
          </button>
        )}
        <button type="submit" className="tombol-utama px-7" disabled={mengirim}>
          {mengirim ? 'Menyimpan...' : labelSubmit}
        </button>
      </div>
    </form>
  )
}

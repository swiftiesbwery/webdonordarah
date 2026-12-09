import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { api } from '../lib/api.js'
import { formatTanggal, formatTanggalJam } from '../lib/format.js'
import { useToast } from '../context/ToastContext.jsx'
import { GolonganChip } from '../components/Badge.jsx'
import Field, { kelasInput } from '../components/Field.jsx'
import Icon from '../components/Icon.jsx'
import { ErrorAlert, Kosong, Loading } from '../components/StateViews.jsx'

const FORM_AWAL = { beratBadan: '', hemoglobin: '', tekananDarah: '', volumeMl: '350', catatan: '' }

export default function CatatDonasi() {
  const toast = useToast()
  const [params] = useSearchParams()
  const [cari, setCari] = useState('')
  const [hasilCari, setHasilCari] = useState([])
  const [mencari, setMencari] = useState(false)
  const [pendonor, setPendonor] = useState(null)
  const [form, setForm] = useState(FORM_AWAL)
  const [errors, setErrors] = useState({})
  const [pesan, setPesan] = useState('')
  const [mengirim, setMengirim] = useState(false)
  const [sukses, setSukses] = useState(null)
  const [terbaru, setTerbaru] = useState(null)

  // Jika datang dari halaman pendonor (?pendonorId=12), langsung pilih pendonor tsb.
  useEffect(() => {
    const idAwal = params.get('pendonorId')
    if (idAwal) api(`/pendonor/${idAwal}`).then(setPendonor).catch(() => {})
  }, [params])

  // Riwayat donasi terbaru (panel kanan)
  function muatTerbaru() {
    api('/donasi', { params: { limit: 6 } }).then(setTerbaru).catch(() => setTerbaru([]))
  }
  useEffect(muatTerbaru, [])

  // Cari pendonor dari backend (debounce 300 ms)
  useEffect(() => {
    if (!cari.trim()) {
      setHasilCari([])
      return
    }
    setMencari(true)
    const t = setTimeout(() => {
      api('/pendonor', { params: { q: cari.trim(), limit: 6 } })
        .then((d) => setHasilCari(d.data))
        .catch(() => setHasilCari([]))
        .finally(() => setMencari(false))
    }, 300)
    return () => clearTimeout(t)
  }, [cari])

  function pilihPendonor(p) {
    setPendonor(p)
    setCari('')
    setHasilCari([])
    setErrors({})
    setPesan('')
    setSukses(null)
  }

  const ubah = (field) => (e) => setForm({ ...form, [field]: e.target.value })

  async function kirim(e) {
    e.preventDefault()
    setMengirim(true)
    setErrors({})
    setPesan('')
    try {
      const hasil = await api('/donasi', { method: 'POST', body: { ...form, pendonorId: pendonor?.id } })
      toast(hasil.message)
      setSukses(hasil.data)
      setForm(FORM_AWAL)
      setPendonor(null)
      muatTerbaru()
    } catch (err) {
      setErrors(err.errors)
      setPesan(err.message)
    } finally {
      setMengirim(false)
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-4xl font-extrabold tracking-tight">Catat Donasi</h1>
        <p className="mt-2 text-stone-600">Setiap donasi menghasilkan satu kantong baru yang langsung masuk stok (masa simpan 35 hari).</p>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.4fr_1fr]">
        <form onSubmit={kirim} noValidate className="space-y-6">
          {sukses && (
            <div className="flex items-start gap-4 rounded-2xl border border-green-200 bg-green-50 p-5">
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-green-600 text-white"><Icon name="check" className="size-5" strokeWidth={2.5} /></span>
              <div>
                <p className="font-bold text-green-900">Donasi {sukses.kode} dari {sukses.pendonor} tersimpan</p>
                <p className="text-green-900">
                  Kantong <b>{sukses.kantong.kode}</b> ({sukses.kantong.golongan}, {sukses.kantong.volumeMl} ml) masuk stok, kedaluwarsa {formatTanggal(sukses.kantong.tanggalKedaluwarsa)}.
                </p>
              </div>
            </div>
          )}
          {pesan && <ErrorAlert error={pesan} judul="Donasi belum tersimpan" />}

          <section className="kartu space-y-4 p-6">
            <h2 className="text-lg font-bold">1. Pilih pendonor</h2>
            {pendonor ? (
              <div className="flex flex-wrap items-center gap-4 rounded-xl border border-darah-100 bg-darah-50/50 p-4">
                <GolonganChip kode={pendonor.golongan} />
                <div className="flex-1">
                  <p className="font-bold">{pendonor.nama}</p>
                  <p className="text-sm text-stone-600">
                    {pendonor.kode} · {pendonor.umur} th · {pendonor.donasiTerakhir ? `terakhir donor ${formatTanggal(pendonor.donasiTerakhir)}` : 'belum pernah donor'}
                  </p>
                  {!pendonor.layakDonor && (
                    <p className="mt-1 text-sm font-semibold text-amber-800">Masih masa jeda, bisa donor mulai {formatTanggal(pendonor.bisaDonorLagiPada)}</p>
                  )}
                </div>
                <button type="button" className="tombol-hantu text-sm" onClick={() => setPendonor(null)}>Ganti</button>
              </div>
            ) : (
              <div className="relative">
                <Field error={errors.pendonorId}>
                  <div className="relative">
                    <Icon name="search" className="absolute top-1/2 left-4 size-5 -translate-y-1/2 text-stone-400" />
                    <input className={`${kelasInput(errors.pendonorId)} pl-12`} placeholder="Ketik nama, telepon, atau kode PDN" value={cari} onChange={(e) => setCari(e.target.value)} />
                  </div>
                </Field>
                {cari && (
                  <div className="absolute inset-x-0 top-full z-10 mt-2 overflow-hidden rounded-xl border border-stone-200 bg-white shadow-lg">
                    {mencari ? (
                      <Loading teks="Mencari..." className="py-5" />
                    ) : hasilCari.length === 0 ? (
                      <p className="p-4 text-sm text-stone-500">
                        Tidak ditemukan. <Link to="/pendonor/baru" className="font-semibold text-darah-700">Tambah pendonor baru</Link>
                      </p>
                    ) : (
                      hasilCari.map((p) => (
                        <button type="button" key={p.id} onClick={() => pilihPendonor(p)} className="flex w-full items-center gap-3 border-b border-stone-100 px-4 py-3 text-left last:border-0 hover:bg-darah-50">
                          <GolonganChip kode={p.golongan} />
                          <span className="flex-1">
                            <span className="font-semibold">{p.nama}</span> <span className="text-sm text-stone-500">{p.kode}</span>
                          </span>
                          <span className={`text-xs font-semibold ${p.layakDonor ? 'text-green-700' : 'text-amber-700'}`}>{p.layakDonor ? 'Boleh donor' : 'Masa jeda'}</span>
                        </button>
                      ))
                    )}
                  </div>
                )}
              </div>
            )}
          </section>

          <section className="kartu space-y-5 p-6">
            <h2 className="text-lg font-bold">2. Hasil pemeriksaan</h2>
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Berat badan (kg)" error={errors.beratBadan} hint="Minimal 45 kg">
                <input type="number" className={kelasInput(errors.beratBadan)} value={form.beratBadan} onChange={ubah('beratBadan')} />
              </Field>
              <Field label="Hemoglobin (g/dL)" error={errors.hemoglobin} hint="12,5 – 17">
                <input type="number" step="0.1" className={kelasInput(errors.hemoglobin)} value={form.hemoglobin} onChange={ubah('hemoglobin')} />
              </Field>
              <Field label="Tekanan darah" error={errors.tekananDarah}>
                <input className={kelasInput(errors.tekananDarah)} value={form.tekananDarah} onChange={ubah('tekananDarah')} placeholder="120/80" />
              </Field>
              <Field label="Volume kantong" error={errors.volumeMl}>
                <select className={kelasInput(errors.volumeMl)} value={form.volumeMl} onChange={ubah('volumeMl')}>
                  <option value="350">350 ml</option>
                  <option value="450">450 ml</option>
                </select>
              </Field>
            </div>
            <Field label="Catatan (opsional)" error={errors.catatan}>
              <textarea rows={2} className={kelasInput(errors.catatan)} value={form.catatan} onChange={ubah('catatan')} />
            </Field>
            <div className="flex justify-end">
              <button className="tombol-utama px-7" disabled={mengirim}>{mengirim ? 'Menyimpan...' : 'Simpan Donasi'}</button>
            </div>
          </section>
        </form>

        <section className="kartu h-fit p-6">
          <h2 className="mb-4 text-lg font-bold">Donasi terbaru</h2>
          {terbaru === null ? (
            <Loading className="py-8" />
          ) : terbaru.length === 0 ? (
            <Kosong judul="Belum ada donasi" className="py-6" />
          ) : (
            <ul className="space-y-2.5">
              {terbaru.map((d) => (
                <li key={d.id} className="flex items-center gap-3 rounded-xl bg-darah-50/60 px-4 py-3">
                  <GolonganChip kode={d.golongan} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold">{d.pendonor}</p>
                    <p className="text-xs text-stone-500">{formatTanggalJam(d.tanggal)}{d.petugas ? ` · ${d.petugas}` : ''}</p>
                  </div>
                  <span className="text-sm font-semibold text-stone-600">{d.kantong}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  )
}

import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { api } from '../lib/api.js'
import { formatTanggal, keInputTanggal } from '../lib/format.js'
import { useToast } from '../context/ToastContext.jsx'
import Badge from '../components/Badge.jsx'
import Field, { kelasInput } from '../components/Field.jsx'
import Icon from '../components/Icon.jsx'
import { ErrorAlert, Kosong, Loading } from '../components/StateViews.jsx'

const KOSONG = { nama: '', jenisKelamin: '', tanggalLahir: '', telepon: '', alamat: '', golonganId: '' }

/** /pendonor/baru (tambah) dan /pendonor/:id (detail + ubah) */
export default function PendonorFormPage() {
  const { id } = useParams()
  const modeUbah = Boolean(id)
  const navigate = useNavigate()
  const toast = useToast()
  const [form, setForm] = useState(KOSONG)
  const [detail, setDetail] = useState(null)
  const [golongan, setGolongan] = useState([])
  const [memuat, setMemuat] = useState(true)
  const [errorMuat, setErrorMuat] = useState(null)
  const [errors, setErrors] = useState({})
  const [pesan, setPesan] = useState('')
  const [mengirim, setMengirim] = useState(false)

  useEffect(() => {
    const permintaan = [api('/golongan'), modeUbah ? api(`/pendonor/${id}`) : Promise.resolve(null)]
    Promise.all(permintaan)
      .then(([g, p]) => {
        setGolongan(g)
        if (p) {
          setDetail(p)
          setForm({
            nama: p.nama,
            jenisKelamin: p.jenisKelamin,
            tanggalLahir: keInputTanggal(p.tanggalLahir),
            telepon: p.telepon,
            alamat: p.alamat ?? '',
            golonganId: String(p.golonganId),
          })
        }
      })
      .catch(setErrorMuat)
      .finally(() => setMemuat(false))
  }, [id, modeUbah])

  const ubah = (field) => (e) => setForm({ ...form, [field]: e.target.value })

  async function kirim(e) {
    e.preventDefault()
    setMengirim(true)
    setErrors({})
    setPesan('')
    try {
      const hasil = await api(modeUbah ? `/pendonor/${id}` : '/pendonor', { method: modeUbah ? 'PUT' : 'POST', body: form })
      toast(hasil.message)
      if (modeUbah) setDetail(hasil.data)
      else navigate(`/pendonor/${hasil.data.id}`)
    } catch (err) {
      setErrors(err.errors)
      setPesan(err.message)
    } finally {
      setMengirim(false)
    }
  }

  if (memuat) return <Loading className="py-40" />
  if (errorMuat) return <ErrorAlert error={errorMuat} />

  return (
    <div className="space-y-6">
      <div>
        <Link to="/pendonor" className="font-semibold text-darah-700 hover:underline">‹ Kembali ke daftar</Link>
        <div className="mt-3 flex flex-wrap items-center gap-4">
          <h1 className="text-4xl font-extrabold tracking-tight">{modeUbah ? detail.nama : 'Tambah pendonor'}</h1>
          {modeUbah && <span className="rounded-full bg-stone-100 px-3 py-1 text-sm font-semibold text-stone-600">{detail.kode}</span>}
        </div>
      </div>

      <div className={`grid gap-6 ${modeUbah ? 'xl:grid-cols-[1.3fr_1fr]' : 'max-w-3xl'}`}>
        <form onSubmit={kirim} noValidate className="kartu space-y-5 p-6">
          <h2 className="text-lg font-bold">Data pendonor</h2>
          {pesan && <ErrorAlert error={pesan} />}
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Nama lengkap" error={errors.nama} className="sm:col-span-2">
              <input className={kelasInput(errors.nama)} value={form.nama} onChange={ubah('nama')} />
            </Field>
            <Field label="Jenis kelamin" error={errors.jenisKelamin}>
              <select className={kelasInput(errors.jenisKelamin)} value={form.jenisKelamin} onChange={ubah('jenisKelamin')}>
                <option value="">Pilih</option>
                <option value="L">Laki-laki</option>
                <option value="P">Perempuan</option>
              </select>
            </Field>
            <Field label="Tanggal lahir" error={errors.tanggalLahir}>
              <input type="date" className={kelasInput(errors.tanggalLahir)} value={form.tanggalLahir} onChange={ubah('tanggalLahir')} />
            </Field>
            <Field label="Nomor telepon" error={errors.telepon}>
              <input className={kelasInput(errors.telepon)} value={form.telepon} onChange={ubah('telepon')} placeholder="081234567890" />
            </Field>
            <Field label="Golongan darah" error={errors.golonganId} hint={detail?.jumlahDonasi ? 'Terkunci jika sudah ada riwayat donasi' : undefined}>
              <select className={kelasInput(errors.golonganId)} value={form.golonganId} onChange={ubah('golonganId')}>
                <option value="">Pilih golongan</option>
                {golongan.map((g) => <option key={g.id} value={g.id}>{g.kode}</option>)}
              </select>
            </Field>
            <Field label="Alamat (opsional)" error={errors.alamat} className="sm:col-span-2">
              <textarea rows={2} className={kelasInput(errors.alamat)} value={form.alamat} onChange={ubah('alamat')} />
            </Field>
          </div>
          <div className="flex justify-end">
            <button className="tombol-utama px-7" disabled={mengirim}>{mengirim ? 'Menyimpan...' : modeUbah ? 'Simpan Perubahan' : 'Simpan Pendonor'}</button>
          </div>
        </form>

        {modeUbah && (
          <div className="space-y-6">
            <section className="kartu p-6">
              <p className="text-sm text-stone-500">Kelayakan donor</p>
              {detail.layakDonor ? (
                <>
                  <p className="mt-1 text-xl font-bold text-green-800">Boleh donor hari ini</p>
                  <Link to={`/donasi/baru?pendonorId=${detail.id}`} className="tombol-utama mt-4 w-full"><Icon name="droplet" className="size-5" /> Catat Donasi</Link>
                </>
              ) : (
                <p className="mt-1 text-xl font-bold text-amber-800">Masa jeda — bisa donor mulai {formatTanggal(detail.bisaDonorLagiPada)}</p>
              )}
            </section>
            <section className="kartu p-6">
              <h2 className="mb-4 text-lg font-bold">Riwayat donasi ({detail.riwayatDonasi.length})</h2>
              {detail.riwayatDonasi.length === 0 ? (
                <Kosong judul="Belum pernah donor" className="py-6" />
              ) : (
                <ul className="space-y-2.5">
                  {detail.riwayatDonasi.map((d) => (
                    <li key={d.id} className="flex items-center gap-3 rounded-xl bg-darah-50/60 px-4 py-3">
                      <div className="flex-1">
                        <p className="font-semibold">{formatTanggal(d.tanggal)}</p>
                        <p className="text-xs text-stone-500">{d.kode} · BB {d.beratBadan} kg · Hb {d.hemoglobin} · {d.tekananDarah}</p>
                      </div>
                      {d.kantong && (
                        <div className="text-right">
                          <p className="text-sm font-semibold">{d.kantong.kode}</p>
                          <Badge jenis="kantong" status={d.kantong.status} className="mt-1" />
                        </div>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        )}
      </div>
    </div>
  )
}

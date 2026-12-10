import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { api } from '../lib/api.js'
import { formatJam } from '../lib/format.js'
import BloodBag from '../components/BloodBag.jsx'
import Badge from '../components/Badge.jsx'
import Icon from '../components/Icon.jsx'
import HeroDonor from '../components/HeroDonor.jsx'
import { ErrorAlert, Loading } from '../components/StateViews.jsx'

const INTERVAL_MS = 10000

const LANGKAH = [
  { icon: 'plus', judul: '1. Ajukan permintaan', teks: 'Isi golongan dan jumlah kantong yang dibutuhkan, lengkap dengan rumah sakit tujuan.' },
  { icon: 'check', judul: '2. Diverifikasi petugas', teks: 'Petugas UDD memeriksa data permintaan dan ketersediaan stok secara langsung.' },
  { icon: 'droplet', judul: '3. Kantong dialokasikan', teks: 'Kantong dengan kedaluwarsa terdekat dipilih otomatis, stok langsung diperbarui.' },
]

const SYARAT = [
  'Usia 17–65 tahun dan dalam kondisi sehat',
  'Berat badan minimal 45 kg',
  'Kadar hemoglobin 12,5–17 g/dL',
  'Jarak dari donor sebelumnya minimal 60 hari',
]

export default function Beranda() {
  const [stok, setStok] = useState(null)
  const [error, setError] = useState(null)

  // Ambil stok publik saat halaman dibuka, lalu ulangi tiap 10 detik
  useEffect(() => {
    let aktif = true // mencegah setState setelah halaman ditinggalkan
    async function muat() {
      try {
        const data = await api('/stok/ringkasan')
        if (aktif) {
          setStok(data)
          setError(null)
        }
      } catch (e) {
        if (aktif) setError(e)
      }
    }
    muat()
    const timer = setInterval(muat, INTERVAL_MS)
    return () => {
      aktif = false
      clearInterval(timer)
    }
  }, [])

  return (
    <main className="overflow-x-clip">
      <HeroDonor stok={stok} />

      <section id="stok" className="bg-latar px-6 py-20 sm:px-10 xl:px-[6vw]">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">Stok darah hari ini</h2>
            <p className="mt-2 text-stone-600">
              Kantong yang belum kedaluwarsa, diperbarui otomatis
              {stok && <> · terakhir {formatJam(stok.diperbaruiPada)}</>}.
            </p>
          </div>
          <Link to="/ajukan" className="font-semibold text-darah-700 hover:underline">Ajukan permintaan</Link>
        </div>

        {error && <ErrorAlert error={error} className="mb-4" />}
        {!stok && !error && <Loading />}
        {stok && (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-8">
            {stok.golongan.map((g) => (
              <div key={g.id} className="kartu flex flex-col items-center gap-3 px-3 py-6">
                <BloodBag kode={g.kode} stok={g.stok} status={g.status} className="w-14" />
                <p className="text-xl font-semibold">{g.stok}</p>
                <Badge jenis="stok" status={g.status} />
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="bg-latar px-6 pb-20 sm:px-10 xl:px-[6vw]">
        <h2 className="mb-8 text-2xl font-bold tracking-tight sm:text-3xl">Cara kerja</h2>
        <div className="grid gap-5 md:grid-cols-3">
          {LANGKAH.map((l) => (
            <div key={l.judul} className="kartu p-6">
              <span className="grid size-11 place-items-center rounded-xl bg-darah-100 text-darah-600">
                <Icon name={l.icon} className="size-5" />
              </span>
              <h3 className="mt-4 text-lg font-semibold">{l.judul}</h3>
              <p className="mt-2 text-[15px] leading-relaxed text-stone-600">{l.teks}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="syarat" className="bg-latar px-6 pb-24 sm:px-10 xl:px-[6vw]">
        <div className="kartu grid gap-8 p-8 md:grid-cols-[1fr_1.2fr] md:p-10">
          <div>
            <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">Ingin menjadi pendonor?</h2>
            <p className="mt-3 leading-relaxed text-stone-600">
              Datang langsung ke Unit Donor Darah. Petugas akan mendaftarkan data Anda, memeriksa kondisi, lalu mencatat donasi —
              kantong darah Anda langsung masuk ke stok di atas.
            </p>
          </div>
          <ul className="grid gap-3 sm:grid-cols-2">
            {SYARAT.map((s) => (
              <li key={s} className="flex items-start gap-3 rounded-xl bg-darah-50 p-4">
                <span className="grid size-7 shrink-0 place-items-center rounded-full bg-darah-600 text-white">
                  <Icon name="check" className="size-4" strokeWidth={2.6} />
                </span>
                <span className="text-[15px] font-medium text-stone-800">{s}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </main>
  )
}

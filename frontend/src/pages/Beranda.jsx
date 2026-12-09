import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { api } from '../lib/api.js'
import { formatJam } from '../lib/format.js'
import BloodBag from '../components/BloodBag.jsx'
import Badge from '../components/Badge.jsx'
import Icon from '../components/Icon.jsx'
import { HeroLatar, IlustrasiDarah } from '../components/Hero.jsx'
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
    <main className="mx-auto max-w-[1440px] px-5 sm:px-10">
      <HeroLatar>
        <div className="grid items-center gap-10 px-8 py-14 sm:px-14 lg:grid-cols-[1.35fr_1fr] lg:py-20">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-4 py-1.5 text-sm font-semibold">
              <Icon name="heart" className="size-4" /> Sistem donor dan permintaan darah
            </span>
            <h1 className="mt-6 text-5xl leading-[1.05] font-extrabold tracking-tight sm:text-6xl lg:text-[68px]">
              Darah yang tepat, sampai tepat waktu.
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-white/90">
              Pantau stok per golongan, ajukan permintaan, dan pastikan setiap kantong teralokasi tanpa ganda.
            </p>
            <div className="mt-9 flex flex-wrap gap-4">
              <Link to="/ajukan" className="rounded-xl bg-white px-7 py-3.5 font-bold text-darah-700 shadow-lg transition hover:bg-darah-50">
                Ajukan Permintaan
              </Link>
              <a href="#syarat" className="rounded-xl border-2 border-white/70 px-7 py-3.5 font-bold transition hover:bg-white/10">
                Daftar Jadi Pendonor
              </a>
            </div>
            <dl className="mt-12 flex flex-wrap gap-x-12 gap-y-4">
              <div>
                <dt className="sr-only">Kantong tersedia</dt>
                <dd className="text-4xl font-extrabold">{stok ? stok.total : '–'}</dd>
                <dd className="text-white/85">Kantong tersedia</dd>
              </div>
              <div>
                <dd className="text-4xl font-extrabold">{stok ? stok.golongan.length : 8}</dd>
                <dd className="text-white/85">Golongan terpantau</dd>
              </div>
              <div>
                <dd className="text-4xl font-extrabold">10 dtk</dd>
                <dd className="text-white/85">Pembaruan otomatis</dd>
              </div>
            </dl>
          </div>
          <IlustrasiDarah className="mx-auto w-full max-w-lg" label="O-" />
        </div>
      </HeroLatar>

      <section id="stok" className="mt-20 scroll-mt-8">
        <div className="mb-7 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-4xl font-extrabold tracking-tight">Stok darah hari ini</h2>
            <p className="mt-2 text-stone-600">
              Kantong yang belum kedaluwarsa, diperbarui otomatis
              {stok && <> · terakhir {formatJam(stok.diperbaruiPada)}</>}.
            </p>
          </div>
          <Link to="/ajukan" className="font-bold text-darah-700 hover:underline">Ajukan permintaan</Link>
        </div>

        {error && <ErrorAlert error={error} className="mb-4" />}
        {!stok && !error && <Loading />}
        {stok && (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-8">
            {stok.golongan.map((g) => (
              <div key={g.id} className="kartu flex flex-col items-center gap-3 px-3 py-6">
                <BloodBag kode={g.kode} stok={g.stok} status={g.status} className="w-16" />
                <p className="text-2xl font-bold">{g.stok}</p>
                <Badge jenis="stok" status={g.status} />
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="mt-20">
        <h2 className="mb-7 text-4xl font-extrabold tracking-tight">Cara kerja</h2>
        <div className="grid gap-5 md:grid-cols-3">
          {LANGKAH.map((l) => (
            <div key={l.judul} className="kartu p-7">
              <span className="grid size-12 place-items-center rounded-xl bg-darah-100 text-darah-600">
                <Icon name={l.icon} className="size-5" />
              </span>
              <h3 className="mt-5 text-xl font-bold">{l.judul}</h3>
              <p className="mt-2 leading-relaxed text-stone-600">{l.teks}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="syarat" className="mt-20 scroll-mt-8">
        <div className="kartu grid gap-8 p-8 md:grid-cols-[1fr_1.2fr] md:p-10">
          <div>
            <h2 className="text-3xl font-extrabold tracking-tight">Ingin menjadi pendonor?</h2>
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
                <span className="font-medium text-stone-800">{s}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </main>
  )
}

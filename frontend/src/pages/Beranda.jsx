import { useEffect, useRef, useState } from 'react'
import '@fontsource/anton' // font judul yang sama dengan poster stok
import { api } from '../lib/api.js'
import StokPoster from '../components/StokPoster.jsx'
import HeroDonor from '../components/HeroDonor.jsx'
import { ErrorAlert, Loading } from '../components/StateViews.jsx'

const INTERVAL_MS = 10000

// Warna disamakan dengan StokPoster
const GELAP = '#3A0B08'
const KREM = '#F6EADF'
const FONT_JUDUL = "Anton, Impact, 'Arial Narrow', sans-serif"
const BLOB = 'M40 110C20 50 90 10 150 35C200 55 230 20 280 10C340 0 390 40 385 95C382 140 395 175 345 210C300 240 250 250 215 225C180 200 150 240 100 235C40 228 55 160 40 110Z'

const LANGKAH = [
  { judul: 'Ajukan permintaan', teks: 'Isi golongan dan jumlah kantong yang dibutuhkan, lengkap dengan rumah sakit tujuan.' },
  { judul: 'Diverifikasi petugas', teks: 'Petugas UDD memeriksa data permintaan dan ketersediaan stok secara langsung.' },
  { judul: 'Kantong dialokasikan', teks: 'Kantong dengan kedaluwarsa terdekat dipilih otomatis, stok langsung diperbarui.' },
]

const SYARAT = [
  'Usia 17–65 tahun dan dalam kondisi sehat',
  'Berat badan minimal 45 kg',
  'Kadar hemoglobin 12,5–17 g/dL',
  'Jarak dari donor sebelumnya minimal 60 hari',
]

/** Membungkus konten supaya muncul (naik + memudar masuk) saat terlihat di layar. */
function Muncul({ delay = 0, className = '', children }) {
  const ref = useRef(null)
  const [tampil, setTampil] = useState(false)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const pengamat = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setTampil(true)
          pengamat.disconnect() // cukup sekali
        }
      },
      { threshold: 0.15 },
    )
    pengamat.observe(el)
    return () => pengamat.disconnect()
  }, [])

  return (
    <div
      ref={ref}
      style={{ transitionDelay: `${delay}ms` }}
      className={`transition duration-700 ease-out motion-reduce:transition-none ${
        tampil ? 'translate-y-0 opacity-100' : 'translate-y-5 opacity-0 motion-reduce:translate-y-0 motion-reduce:opacity-100'
      } ${className}`}
    >
      {children}
    </div>
  )
}


/** Cek apakah pengguna meminta animasi dikurangi (pengaturan aksesibilitas perangkat). */
const kurangiGerak = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

/**
 * Efek paralaks: isi bergeser lebih lambat/cepat dari gulungan halaman.
 * kecepatan positif = tertinggal (terasa lebih jauh), negatif = lebih cepat.
 * Transform diubah langsung lewat ref (tanpa render ulang) supaya tetap mulus.
 */
function Paralaks({ kecepatan = 0.15, className = '', children }) {
  const ref = useRef(null)

  useEffect(() => {
    const el = ref.current
    if (!el || kurangiGerak()) return
    let bingkai = 0
    const hitung = () => {
      bingkai = 0
      const r = el.parentElement.getBoundingClientRect()
      if (r.bottom < -200 || r.top > window.innerHeight + 200) return // di luar layar, tidak perlu
      el.style.transform = `translate3d(0, ${-r.top * kecepatan}px, 0)`
    }
    const saatGulung = () => {
      if (!bingkai) bingkai = requestAnimationFrame(hitung)
    }
    hitung()
    window.addEventListener('scroll', saatGulung, { passive: true })
    window.addEventListener('resize', saatGulung)
    return () => {
      window.removeEventListener('scroll', saatGulung)
      window.removeEventListener('resize', saatGulung)
      cancelAnimationFrame(bingkai)
    }
  }, [kecepatan])

  return (
    <div ref={ref} className={`will-change-transform ${className}`}>
      {children}
    </div>
  )
}

/** Garis tipis di atas layar yang memanjang sesuai seberapa jauh halaman sudah digulung. */
function BilahProgres() {
  const ref = useRef(null)

  useEffect(() => {
    const el = ref.current
    if (!el || kurangiGerak()) return
    let bingkai = 0
    const hitung = () => {
      bingkai = 0
      const total = document.documentElement.scrollHeight - window.innerHeight
      const p = total > 0 ? Math.min(1, Math.max(0, window.scrollY / total)) : 0
      el.style.transform = `scaleX(${p})`
    }
    const saatGulung = () => {
      if (!bingkai) bingkai = requestAnimationFrame(hitung)
    }
    hitung()
    window.addEventListener('scroll', saatGulung, { passive: true })
    window.addEventListener('resize', saatGulung)
    return () => {
      window.removeEventListener('scroll', saatGulung)
      window.removeEventListener('resize', saatGulung)
      cancelAnimationFrame(bingkai)
    }
  }, [])

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-x-0 top-0 z-[60] h-1">
      <div ref={ref} className="h-full origin-left scale-x-0 bg-[#F6EADF] shadow-[0_0_0_1px_#3A0B08]" />
    </div>
  )
}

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
      <BilahProgres />

      {/* hero bergeser sedikit lebih lambat dari gulungan (paralaks); wadah menahan isi supaya tidak keluar */}
      <div className="relative overflow-hidden bg-[#70100f]">
        <Paralaks kecepatan={0.15}>
          <HeroDonor stok={stok} />
        </Paralaks>
        {/* gradasi: bagian bawah hero memudar jadi warna dasar poster supaya sambungannya menyatu */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-40 bg-gradient-to-b from-transparent to-[#70100f]" />
      </div>

      <section id="stok" className="bg-[#70100f] px-0 py-0">
        {error && <ErrorAlert error={error} className="mb-4" />}
        {!stok && !error && <Loading />}
        {stok && (
          <StokPoster
            stok={stok.golongan}
            total={stok.total}
            menipis={stok.golongan.filter((g) => g.status !== 'AMAN').length}
            bisaDiklik={false}
          />
        )}
      </section>

      {/* Cara kerja + syarat donor: lanjutan merah poster, memudar ke warna latar di bagian bawah */}
      <section className="relative overflow-hidden bg-gradient-to-b from-[#70100f] from-65% via-[#a8605d] via-90% to-latar px-6 pb-32 pt-4 sm:px-10 xl:px-[6vw]">
        <div className="pointer-events-none absolute inset-0">
          <Paralaks kecepatan={-0.18}>
            <svg
              aria-hidden="true"
              viewBox="0 0 420 260"
              className="absolute -right-16 top-20 w-[360px] opacity-30 sm:w-[460px]"
            >
              <path d={BLOB} fill="#9a2a28" />
            </svg>
          </Paralaks>
        </div>

        <div className="relative">
          <Muncul>
            <p className="flex items-center gap-2 text-[15px] font-bold tracking-[0.23em] text-[#F6EADF]">
              <svg width="14" height="18" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M12 2c5 6 9 10.5 9 15a9 9 0 0 1-18 0c0-4.5 4-9 9-15z" fill={KREM} stroke={GELAP} strokeWidth="2.5" />
              </svg>
              TIGA LANGKAH
            </p>
          </Muncul>

          <Muncul delay={100}>
            <h2
              className="mb-10 mt-1 text-[clamp(48px,7vw,76px)] leading-none"
              style={{ fontFamily: FONT_JUDUL, color: KREM, textShadow: `3px 3px 0 ${GELAP}` }}
            >
              CARA KERJA
            </h2>
          </Muncul>

          <div className="grid gap-10 md:grid-cols-3">
            {LANGKAH.map((l, i) => (
              <Muncul key={l.judul} delay={200 + i * 150}>
                <div
                  className="text-[88px] leading-none"
                  style={{ fontFamily: FONT_JUDUL, color: KREM, textShadow: `4px 4px 0 ${GELAP}` }}
                >
                  {i + 1}
                </div>
                <h3 className="mt-2 text-lg font-bold text-[#F6EADF]">{l.judul}</h3>
                <p className="mt-1.5 max-w-sm text-[15px] leading-relaxed text-[#FFE3DD]">{l.teks}</p>
              </Muncul>
            ))}
          </div>

          <Muncul delay={150} className="mt-16">
            <div
              id="syarat"
              className="grid gap-6 rounded-[20px] border-[3px] border-[#3A0B08] bg-[#F6EADF] p-6 shadow-[5px_6px_0_#3A0B08] md:grid-cols-[1fr_1.1fr] md:items-center md:p-8"
            >
              <div>
                <h2 className="text-[clamp(30px,4vw,42px)] leading-[1.05] text-[#70100f]" style={{ fontFamily: FONT_JUDUL }}>
                  INGIN MENJADI PENDONOR?
                </h2>
                <p className="mt-3 leading-relaxed text-[#3A0B08]">
                  Datang langsung ke Unit Donor Darah. Petugas akan mendaftarkan data Anda, memeriksa kondisi, lalu mencatat donasi —
                  kantong darah Anda langsung masuk ke stok di atas.
                </p>
              </div>
              <ul className="grid gap-2 sm:grid-cols-2">
                {SYARAT.map((s) => (
                  <li
                    key={s}
                    className="rounded-xl border-2 border-[#3A0B08] bg-white px-3.5 py-2.5 text-sm font-semibold text-[#3A0B08]"
                  >
                    {s}
                  </li>
                ))}
              </ul>
            </div>
          </Muncul>
        </div>
      </section>
    </main>
  )
}
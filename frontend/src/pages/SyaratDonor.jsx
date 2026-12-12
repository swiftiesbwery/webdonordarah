import { useEffect, useRef } from 'react'
import { Link } from 'react-router'
import selSrc from '../assets/hero/sel.webp'
import NotifDonor from '../components/NotifDonor.jsx'

// Syarat utama (sama dengan kotak "Ingin menjadi pendonor?" di homepage).
// Usia & jeda donor sama dengan aturan backend (rules/konstanta.js)
const SYARAT = [
  'Usia 17–65 tahun dan dalam kondisi sehat',
  'Berat badan minimal 45 kg',
  'Kadar hemoglobin 12,5–17 g/dL',
  'Jarak dari donor sebelumnya minimal 60 hari',
]

const TUNDA = [
  'Sedang demam, flu, batuk, atau merasa tidak enak badan',
  'Sedang minum antibiotik atau obat tertentu',
  'Sedang hamil, menyusui, atau menstruasi',
  'Baru saja cabut gigi, operasi, atau dirawat di rumah sakit',
  'Baru ditato, ditindik, atau menjalani akupunktur',
  'Kurang tidur atau belum makan sebelum datang',
]

const ALUR = [
  { judul: 'Pendaftaran', teks: 'Tunjukkan KTP. Petugas mencatat data Anda atau mencari data donor sebelumnya.' },
  { judul: 'Pemeriksaan', teks: 'Cek berat badan, tekanan darah, dan kadar hemoglobin untuk memastikan Anda layak donor.' },
  { judul: 'Pengambilan darah', teks: 'Sekitar 10–15 menit. Kantong darah Anda langsung tercatat ke stok.' },
  { judul: 'Istirahat', teks: 'Beristirahat 10–15 menit sambil minum dan makan camilan yang disediakan.' },
]

const TIPS = [
  { judul: 'Sebelum donor', arah: 'kiri', isi: ['Tidur cukup minimal 5 jam', 'Makan 3–4 jam sebelum donor', 'Minum air putih lebih banyak', 'Hindari makanan berlemak'] },
  { judul: 'Sesudah donor', arah: 'kanan', isi: ['Minum lebih banyak dalam 24 jam', 'Jangan angkat beban berat hari itu', 'Biarkan plester minimal 4 jam', 'Segera duduk jika merasa pusing'] },
]

// Gugus sel darah di latar (sama seperti hero)
const SEL = [
  { pos: 'right-[-25%] top-[2%] w-[60%]', opacity: 0.1, blur: 2, rot: 20, amp: '12px', dur: '11s', delay: '-3s' },
  { pos: 'left-[-20%] top-[35%] w-[55%]', opacity: 0.13, blur: 1, rot: -30, amp: '14px', dur: '9s', delay: '-6s' },
  { pos: 'right-[-15%] top-[70%] w-[50%]', opacity: 0.15, blur: 0, rot: 160, amp: '16px', dur: '8s', delay: '-1s' },
]

// Kartu krem dengan garis tepi gelap & bayangan tebal (gaya kotak "Ingin menjadi pendonor?")
const kartuKrem = 'rounded-3xl border-2 border-[#3a0907] bg-[#f6e8df] text-[#3a0907] shadow-[6px_6px_0_#3a0907]'

// Jeda animasi untuk item ke-i, supaya muncul berurutan
const tunda = (i, jarak = 0.1) => ({ '--tunda': `${i * jarak}s` })

// Judul bagian: kapital, putih, timbul; ikut muncul saat di-scroll
function JudulBagian({ kecil, children }) {
  return (
    <div data-reveal="naik">
      <p className="flex items-center gap-2 text-sm font-bold tracking-[0.25em] uppercase">
        <span className="size-2 rounded-full bg-white" /> {kecil}
      </p>
      <h2 className="mt-2 font-display text-[clamp(36px,5vw,64px)] leading-none font-extrabold uppercase judul-timbul">{children}</h2>
    </div>
  )
}

export default function SyaratDonor() {
  const rootRef = useRef(null)

  // Pantau semua elemen [data-reveal]; saat masuk layar, pasang data-tampil="1" (sekali saja)
  useEffect(() => {
    const elemen = rootRef.current?.querySelectorAll('[data-reveal]') ?? []
    const pengamat = new IntersectionObserver(
      (entri) => {
        for (const e of entri) {
          if (e.isIntersecting) {
            e.target.dataset.tampil = '1'
            pengamat.unobserve(e.target)
          }
        }
      },
      { threshold: 0.15, rootMargin: '0px 0px -60px 0px' }, // muncul saat 15% elemen sudah terlihat
    )
    elemen.forEach((el) => pengamat.observe(el))
    return () => pengamat.disconnect()
  }, [])

  return (
    <div ref={rootRef} className="relative isolate min-h-svh overflow-hidden bg-[#70100f] text-white">
      <NotifDonor />
      {/* Latar: sel darah melayang */}
      {SEL.map((c, i) => (
        <div key={i} className={`pointer-events-none absolute -z-10 ${c.pos}`} style={{ opacity: c.opacity }}>
          <img
            src={selSrc}
            alt=""
            aria-hidden="true"
            className="melayang w-full"
            style={{ filter: c.blur ? `blur(${c.blur}px)` : undefined, rotate: `${c.rot}deg`, '--amp': c.amp, animationDuration: c.dur, animationDelay: c.delay }}
          />
        </div>
      ))}

      <main className="mx-auto max-w-[1300px] px-6 pt-32 pb-24 sm:px-10">
        {/* Judul halaman: muncul berurutan saat halaman dibuka */}
        <section className="text-center">
          <p className="isi-muncul text-sm font-bold tracking-[0.25em] uppercase text-white/80" style={{ animationDelay: '0.1s' }}>
            Panduan pendonor
          </p>
          <h1
            className="isi-muncul mt-3 font-display text-[clamp(44px,7vw,96px)] leading-[0.95] font-extrabold uppercase judul-timbul"
            style={{ animationDelay: '0.25s' }}
          >
            Syarat Donor
          </h1>
          <p className="isi-muncul mx-auto mt-5 max-w-2xl text-lg leading-relaxed text-white/85" style={{ animationDelay: '0.4s' }}>
            Satu kantong darah Anda bisa membantu pasien yang membutuhkan. Cek dulu syaratnya sebelum datang ke Unit Donor Darah.
          </p>
        </section>

        {/* Bagian dari homepage: Ingin menjadi pendonor? (pop) */}
        <section data-reveal="pop" className={`${kartuKrem} mt-14 grid gap-8 p-8 md:grid-cols-[1fr_1.2fr] md:p-10`}>
          <div>
            <h2 className="font-display text-[clamp(30px,3.6vw,46px)] leading-none font-extrabold uppercase text-darah-800">
              Ingin menjadi pendonor?
            </h2>
            <p className="mt-4 text-lg leading-relaxed">
              Datang langsung ke Unit Donor Darah. Petugas akan mendaftarkan data Anda, memeriksa kondisi, lalu mencatat donasi —
              kantong darah Anda langsung masuk ke stok.
            </p>
          </div>
          <ul className="grid content-start gap-3 sm:grid-cols-2">
            {SYARAT.map((s, i) => (
              <li
                key={s}
                data-reveal="pop"
                style={tunda(i + 2, 0.12)}
                className="rounded-xl border-2 border-[#3a0907] bg-white px-4 py-3 font-semibold"
              >
                {s}
              </li>
            ))}
          </ul>
        </section>

        {/* Kondisi yang membuat donor ditunda (naik satu per satu) */}
        <section className="mt-24">
          <JudulBagian kecil="Perhatikan">Tunda dulu jika…</JudulBagian>
          <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {TUNDA.map((t, i) => (
              <li
                key={t}
                data-reveal="naik"
                style={tunda(i, 0.08)}
                className="flex items-start gap-3 rounded-2xl border border-white/20 bg-white/10 p-5 backdrop-blur-sm"
              >
                <span className="grid size-7 shrink-0 place-items-center rounded-full bg-white text-sm font-black text-darah-700">✕</span>
                <span className="text-white/90">{t}</span>
              </li>
            ))}
          </ul>
          <p data-reveal="naik" className="mt-5 text-sm text-white/70">
            Keputusan akhir layak atau tidaknya donor ditentukan petugas setelah pemeriksaan.
          </p>
        </section>

        {/* Alur di hari donor (gaya angka besar seperti "Cara Kerja") */}
        <section className="mt-24">
          <JudulBagian kecil="Empat langkah">Alur hari donor</JudulBagian>
          <div className="mt-10 grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
            {ALUR.map((a, i) => (
              <div key={a.judul} data-reveal="naik" style={tunda(i, 0.15)}>
                <p className="font-display text-7xl leading-none font-extrabold judul-timbul">{i + 1}</p>
                <h3 className="mt-4 text-xl font-bold">{a.judul}</h3>
                <p className="mt-2 leading-relaxed text-white/85">{a.teks}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Tips sebelum (dari kiri) & sesudah (dari kanan) */}
        <section className="mt-24 grid gap-8 md:grid-cols-2">
          {TIPS.map((t) => (
            <div key={t.judul} data-reveal={t.arah} className={`${kartuKrem} p-8`}>
              <h3 className="font-display text-3xl font-extrabold uppercase text-darah-800">{t.judul}</h3>
              <ul className="mt-5 space-y-3">
                {t.isi.map((x) => (
                  <li key={x} className="flex items-center gap-3 text-lg">
                    <span className="grid size-6 shrink-0 place-items-center rounded-full bg-darah-700 text-xs font-black text-white">✓</span>
                    {x}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </section>

        {/* Ajakan (pop) */}
        <section data-reveal="pop" className="mt-24 text-center">
          <h2 className="font-display text-[clamp(34px,5vw,64px)] leading-none font-extrabold uppercase judul-timbul">Sudah memenuhi syarat?</h2>
          <p className="mx-auto mt-4 max-w-xl text-lg text-white/85">Cek golongan darah yang sedang dibutuhkan, lalu datang ke Unit Donor Darah terdekat.</p>
          <div className="mt-8 flex flex-wrap justify-center gap-4">
            <Link to="/" className="tombol-timbul bg-white text-darah-700">Cek Stok Darah</Link>
            <Link to="/ajukan" className="tombol-timbul border-2 border-white/80 bg-darah-800/40 text-white">Ajukan Permintaan</Link>
          </div>
        </section>
      </main>
    </div>
  )
}
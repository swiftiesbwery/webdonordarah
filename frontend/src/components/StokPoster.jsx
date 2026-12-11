import { useEffect, useId, useState } from 'react'
import { useNavigate } from 'react-router'
import '@fontsource/anton' // font tebal condensed untuk judul dan angka
import selSrc from '../assets/hero/sel.webp' // gambar sel darah yang sama dengan hero beranda

/**
 * Poster "Stok Darah" (gaya ilustrasi) untuk Beranda dan Dashboard.
 * Warna dasar, motif sel darah, dan gumpalan merah disamakan dengan HeroDonor.
 * Isi cairan di tiap kantong mengikuti jumlah stok dan beranimasi tiap data diperbarui (polling 10 detik).
 *
 * props:
 *  - stok: [{ id, kode, stok, status }]  (status: 'AMAN' | 'MENIPIS' | 'KOSONG')
 *  - total: angka total kantong
 *  - menipis: jumlah golongan menipis
 *  - animasiAwal: isi kantong naik dari kosong saat halaman dibuka (default true)
 *  - bisaDiklik: kantong membuka /stok?golonganId=... (hanya untuk petugas yang login). Di Beranda publik isi false.
 */

// ====== Angka yang boleh diubah ======
const UKURAN_JUDUL = 92 // "STOK DARAH"
const UKURAN_ANGKA = 64 // angka stok di bawah kantong
const KAPASITAS = 30 // stok sebanyak ini = kantong penuh (sama dengan BloodBag.jsx)
const TINGGI_FADE = 140 // tinggi gradasi di tepi atas poster (supaya menyatu dengan hero)
// =====================================

const W = 1600
const H = 690 // tinggi ekstra di bawah untuk gradasi penyambung
const TINGGI_FADE_BAWAH = 90 // gradasi di tepi bawah poster (supaya menyatu dengan bagian Cara kerja)
const MERAH = '#70100f' // warna dasar hero (HeroDonor)
const GUMPALAN = '#9a2a28' // warna gumpalan di hero
const MERAH_ISI = '#9a2a28' // cairan darah di kantong
const GELOMBANG = '#d98582'
const GELAP = '#3A0B08'
const KREM = '#F6EADF'
const TEKS_LEMBUT = '#FFE3DD'
const FONT_JUDUL = "Anton, Impact, 'Arial Narrow', sans-serif"
const FONT_TEKS = "Poppins, ui-sans-serif, system-ui, sans-serif" // font body situs

// Gumpalan merah yang sama dengan hero
const BLOB = 'M40 110C20 50 90 10 150 35C200 55 230 20 280 10C340 0 390 40 385 95C382 140 395 175 345 210C300 240 250 250 215 225C180 200 150 240 100 235C40 228 55 160 40 110Z'

// Gugus sel darah: [x, y, lebar, putar, opacity] (gambar sel.webp berukuran 1000 x 1069)
const SEL = [
  [-300, -150, 900, -14, 0.14],
  [1000, -260, 800, 70, 0.2],
  [620, 330, 780, 28, 0.13],
  [-260, 400, 700, 160, 0.18],
]

function Latar() {
  return (
    <g>
      {SEL.map(([x, y, w, rot, op], i) => {
        const h = w * (1069 / 1000)
        return (
          <image
            key={i}
            href={selSrc}
            x={x}
            y={y}
            width={w}
            height={h}
            opacity={op}
            transform={`rotate(${rot} ${x + w / 2} ${y + h / 2})`}
            preserveAspectRatio="xMidYMid meet"
          />
        )
      })}
      <path transform="translate(1000 -50) scale(1.8)" d={BLOB} fill={GUMPALAN} opacity="0.5" />
      <path transform="translate(430 830) rotate(165) scale(1.4)" d={BLOB} fill={GUMPALAN} opacity="0.32" />
    </g>
  )
}

/** Satu kantong darah. Tinggi cairan = stok / KAPASITAS, bergerak halus lewat CSS transition. */
function Kantong({ kode, stok, status, siap }) {
  const id = useId().replace(/:/g, '')
  const menipis = status !== 'AMAN'
  const persen = stok <= 0 ? 0 : Math.max(0.1, Math.min(1, stok / KAPASITAS)) * 0.92
  const tinggi = 142 * persen
  const y = siap ? 188 - tinggi : 188 // 188 = dasar kantong (kosong)

  return (
    <svg x="0" y="0" width="160" height="236" viewBox="0 0 160 236" fill="none" overflow="visible">
      <defs>
        <clipPath id={`badan-${id}`}>
          <rect x="22" y="44" width="116" height="144" rx="26" />
        </clipPath>
      </defs>
      <ellipse cx="80" cy="226" rx="58" ry="8" fill={GELAP} opacity="0.35" />
      <rect x="68" y="186" width="24" height="34" rx="8" fill={KREM} stroke={GELAP} strokeWidth="5" />
      <rect x="22" y="44" width="116" height="144" rx="26" fill={KREM} stroke={GELAP} strokeWidth="5" />

      {/* cairan darah: grup ini digeser naik/turun sesuai stok */}
      <g clipPath={`url(#badan-${id})`}>
        <g style={{ transform: `translateY(${y}px)`, transition: 'transform 900ms cubic-bezier(0.2, 0.8, 0.2, 1)' }}>
          {stok > 0 && (
            <>
              <rect x="22" y="0" width="116" height="190" fill={MERAH_ISI} />
              <path d="M22 0 q14 -9 29 0 t29 0 t29 0 t29 0 V10 H22z" fill={MERAH_ISI} />
              <path d="M22 14 q14 -6 29 0 t29 0 t29 0 t29 0" stroke={GELOMBANG} strokeWidth="3" strokeLinecap="round" opacity="0.8" />
            </>
          )}
        </g>
      </g>

      <rect x="30" y="56" width="9" height="112" rx="4.5" fill="#fff" opacity="0.75" />
      <rect x="30" y="28" width="100" height="22" rx="8" fill={KREM} stroke={GELAP} strokeWidth="5" />
      <circle cx="80" cy="14" r="8" stroke={GELAP} strokeWidth="5" />
      <rect x="46" y="84" width="68" height="48" rx="10" fill="#fff" stroke={GELAP} strokeWidth="5" />
      <text x="80" y="120" textAnchor="middle" fontFamily={FONT_JUDUL} fontSize="32" fill={MERAH}>{kode}</text>

      {menipis && (
        <g>
          <circle cx="132" cy="44" r="17" fill={GELAP} stroke={KREM} strokeWidth="3.5" />
          <text x="132" y="51" textAnchor="middle" fontFamily={FONT_JUDUL} fontSize="22" fill={KREM}>!</text>
        </g>
      )}
    </svg>
  )
}

const LABEL = { AMAN: 'AMAN', MENIPIS: 'MENIPIS', KOSONG: 'KOSONG' }

export default function StokPoster({ stok = [], total = 0, menipis = 0, animasiAwal = true, bisaDiklik = true }) {
  const navigate = useNavigate()
  const [siap, setSiap] = useState(!animasiAwal)

  useEffect(() => {
    const t = requestAnimationFrame(() => setSiap(true)) // memicu animasi isi kantong naik saat pertama tampil
    return () => cancelAnimationFrame(t)
  }, [])

  const kolom = 1440 / Math.max(stok.length, 1)
  const skala = 1.1875

  return (
    <section aria-label="Stok per golongan darah" className="overflow-x-auto bg-[#70100f]">
      <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full min-w-[900px] select-none" role="group">
        <defs>
          <clipPath id="poster-bulat"><rect width={W} height={H} /></clipPath>
          {/* gradasi tepi atas: merah dasar memudar ke transparan, menyambung dengan bawah hero */}
          <linearGradient id="poster-fade-atas" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={MERAH} stopOpacity="1" />
            <stop offset="1" stopColor={MERAH} stopOpacity="0" />
          </linearGradient>
          {/* gradasi tepi bawah: motif memudar jadi merah rata, tanpa garis pemisah */}
          <linearGradient id="poster-fade-bawah" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={MERAH} stopOpacity="0" />
            <stop offset="1" stopColor={MERAH} stopOpacity="1" />
          </linearGradient>
        </defs>
        <g clipPath="url(#poster-bulat)">
          <rect width={W} height={H} fill={MERAH} />
          <Latar />
          <rect width={W} height={TINGGI_FADE} fill="url(#poster-fade-atas)" />

          {/* ===== kepala poster ===== */}
          <g transform="translate(80 50) scale(0.8)">
            <path d="M12 2c5 6 9 10.5 9 15a9 9 0 0 1-18 0c0-4.5 4-9 9-15z" fill={KREM} stroke={GELAP} strokeWidth="2.5" />
          </g>
          <text x="112" y="72" fontFamily={FONT_TEKS} fontSize="15" fontWeight="700" letterSpacing="3.5" fill={KREM}>DARAHKITA · UDD</text>
          <text x="84" y="182" fontFamily={FONT_JUDUL} fontSize={UKURAN_JUDUL} fill={GELAP}>STOK DARAH</text>
          <text x="80" y="178" fontFamily={FONT_JUDUL} fontSize={UKURAN_JUDUL} fill={KREM}>STOK DARAH</text>
          <text x="80" y="218" fontFamily={FONT_TEKS} fontSize="18" fontWeight="600" fill={TEKS_LEMBUT}>
            Kantong yang belum kedaluwarsa · diperbarui otomatis tiap 10 detik
          </text>

          {/* kartu total */}
          <rect x="1336" y="64" width="190" height="126" rx="22" fill={GELAP} />
          <rect x="1330" y="58" width="190" height="126" rx="22" fill={KREM} stroke={GELAP} strokeWidth="4.5" />
          <text x="1425" y="130" textAnchor="middle" fontFamily={FONT_JUDUL} fontSize="64" fill={MERAH}>{total}</text>
          <text x="1425" y="162" textAnchor="middle" fontFamily={FONT_TEKS} fontSize="11.5" fontWeight="700" letterSpacing="1.8" fill={MERAH}>KANTONG TERSEDIA</text>

          {/* pil jumlah golongan menipis */}
          {menipis > 0 ? (
            <g>
              <rect x="1250" y="206" width="270" height="40" rx="20" fill={GELAP} />
              <circle cx="1276" cy="226" r="11" fill={KREM} />
              <text x="1276" y="232" textAnchor="middle" fontFamily={FONT_JUDUL} fontSize="15" fill={GELAP}>!</text>
              <text x="1300" y="231" fontFamily={FONT_TEKS} fontSize="12.5" fontWeight="700" letterSpacing="1.2" fill={KREM}>
                {menipis} GOLONGAN MENIPIS
              </text>
            </g>
          ) : (
            <g>
              <rect x="1250" y="206" width="270" height="40" rx="20" fill={KREM} stroke={GELAP} strokeWidth="3.5" />
              <text x="1385" y="231" textAnchor="middle" fontFamily={FONT_TEKS} fontSize="12.5" fontWeight="700" letterSpacing="1.2" fill={MERAH}>SEMUA GOLONGAN AMAN</text>
            </g>
          )}

          {/* ===== deretan kantong ===== */}
          {stok.map((g, i) => {
            const cx = 80 + kolom * i + kolom / 2
            const buka = () => navigate(`/stok?golonganId=${g.id}`)
            return (
              <g
                key={g.id}
                transform={`translate(${cx} 0)`}
                role={bisaDiklik ? 'link' : 'img'}
                tabIndex={bisaDiklik ? 0 : undefined}
                aria-label={`Golongan ${g.kode}: ${g.stok} kantong, ${LABEL[g.status] ?? g.status}${bisaDiklik ? '. Lihat detail' : ''}`}
                onClick={bisaDiklik ? buka : undefined}
                onKeyDown={bisaDiklik ? (e) => (e.key === 'Enter' || e.key === ' ') && buka() : undefined}
                className={bisaDiklik ? 'cursor-pointer outline-none transition-transform duration-200 hover:-translate-y-1.5 focus-visible:-translate-y-1.5' : undefined}
              >
                <g transform={`translate(${-80 * skala} 262) scale(${skala})`}>
                  <Kantong kode={g.kode} stok={g.stok} status={g.status} siap={siap} />
                </g>
                <text x="0" y="602" textAnchor="middle" fontFamily={FONT_JUDUL} fontSize={UKURAN_ANGKA} fill={KREM}>{g.stok}</text>
              </g>
            )
          })}

          <rect y={H - TINGGI_FADE_BAWAH} width={W} height={TINGGI_FADE_BAWAH} fill="url(#poster-fade-bawah)" />
        </g>
      </svg>
    </section>
  )
}
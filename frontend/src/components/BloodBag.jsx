import { useId } from 'react'

/**
 * Ilustrasi kantong darah. Tinggi cairan mengikuti jumlah stok.
 * props: kode ("A+"), stok (angka), status ('AMAN' | 'MENIPIS' | 'KOSONG'), kapasitas (stok = penuh)
 */
export default function BloodBag({ kode, stok = 0, status = 'AMAN', kapasitas = 30, className = 'w-14' }) {
  const id = useId()
  const level = stok === 0 ? 0 : Math.max(0.14, Math.min(1, stok / kapasitas))
  const tinggiIsi = 58 * level
  const aman = status === 'AMAN'

  return (
    <svg viewBox="0 0 60 96" className={className} role="img" aria-label={`Kantong ${kode}: ${stok}`}>
      <defs>
        <linearGradient id={`isi-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={aman ? '#e0465a' : '#f6b8c0'} />
          <stop offset="1" stopColor={aman ? '#b51c30' : '#ee95a1'} />
        </linearGradient>
        <clipPath id={`badan-${id}`}>
          <rect x="9" y="17" width="42" height="58" rx="9" />
        </clipPath>
      </defs>
      <circle cx="30" cy="6" r="3.4" fill="none" stroke="#d8a9af" strokeWidth="1.6" />
      <rect x="26" y="10" width="8" height="7" rx="1.5" fill="#efd3d7" />
      <rect x="9" y="17" width="42" height="58" rx="9" fill="#fdf1f2" stroke="#f0cdd2" strokeWidth="1.2" />
      <g clipPath={`url(#badan-${id})`}>
        <path
          d={`M9 ${75 - tinggiIsi + 2} Q 20 ${75 - tinggiIsi - 2} 30 ${75 - tinggiIsi + 1} T 51 ${75 - tinggiIsi} V 80 H 9 Z`}
          fill={`url(#isi-${id})`}
        />
      </g>
      <rect x="14" y="23" width="3.5" height="44" rx="1.75" fill="#fff" opacity="0.35" />
      <rect x="17" y="30" width="26" height="15" rx="4" fill="#fff" />
      <text x="30" y="40.5" textAnchor="middle" fontSize="8.5" fontWeight="800" fill="#8f1626" fontFamily="Inter Variable, sans-serif">
        {kode}
      </text>
      <rect x="27" y="75" width="6" height="12" rx="2" fill="#e3bcc1" />
    </svg>
  )
}

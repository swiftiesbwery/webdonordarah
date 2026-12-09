// Latar merah bergradasi + ilustrasi kantong & tetes darah (dipakai di beranda dan dashboard)
export function HeroLatar({ children, className = '' }) {
  return (
    <section
      className={`relative overflow-hidden rounded-[28px] bg-linear-to-br from-[#6e0f1b] via-darah-700 to-darah-500 text-white ${className}`}
    >
      <div className="pointer-events-none absolute -top-24 -right-16 size-80 rounded-full bg-white/[0.07]" />
      <div className="pointer-events-none absolute right-48 -bottom-40 size-72 rounded-full bg-white/[0.06]" />
      <div className="relative">{children}</div>
    </section>
  )
}

export function IlustrasiDarah({ className = '', label = 'B+' }) {
  return (
    <svg viewBox="0 0 360 200" className={className} aria-hidden="true">
      <defs>
        <radialGradient id="hero-tetes" cx="0.38" cy="0.35" r="0.75">
          <stop offset="0" stopColor="#ff6b7b" />
          <stop offset="0.55" stopColor="#d42a3f" />
          <stop offset="1" stopColor="#9c1124" />
        </radialGradient>
        <linearGradient id="hero-isi" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#e2475b" />
          <stop offset="1" stopColor="#ad1a2e" />
        </linearGradient>
      </defs>
      <polyline
        points="0,150 110,150 125,120 138,170 150,140 160,150 225,150 238,128 250,162 262,150 360,150"
        fill="none"
        stroke="rgba(255,255,255,0.45)"
        strokeWidth="2"
      />
      <g transform="translate(170 20) rotate(-12)">
        <circle cx="34" cy="2" r="5" fill="none" stroke="rgba(255,255,255,0.75)" strokeWidth="2.5" />
        <rect x="0" y="12" width="68" height="94" rx="14" fill="#fbe9eb" />
        <path d="M0 50 Q 20 42 34 50 T 68 48 V 92 a14 14 0 0 1 -14 14 H14 A14 14 0 0 1 0 92 Z" fill="url(#hero-isi)" />
        <rect x="16" y="34" width="36" height="22" rx="5" fill="#fff" />
        <text x="34" y="50" textAnchor="middle" fontSize="14" fontWeight="800" fill="#8f1626" fontFamily="Inter Variable, sans-serif">
          {label}
        </text>
        <rect x="30" y="106" width="8" height="14" rx="3" fill="#f3d2d6" />
      </g>
      <path d="M300 18 C 300 18 344 72 344 104 A 44 44 0 0 1 256 104 C 256 72 300 18 300 18 Z" fill="url(#hero-tetes)" />
      <path d="M281 104 Q 281 124 296 132" fill="none" stroke="rgba(255,255,255,0.55)" strokeWidth="5" strokeLinecap="round" />
    </svg>
  )
}

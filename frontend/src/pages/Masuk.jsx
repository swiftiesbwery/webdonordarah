import { useEffect, useRef, useState } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router'
import { useAuth } from '../context/AuthContext.jsx'
import Logo from '../components/Logo.jsx'
import { ErrorAlert } from '../components/StateViews.jsx'
import selSrc from '../assets/hero/sel.webp'

// Gugus sel darah di latar pada empat kedalaman (makin besar depth, makin jauh bergeser)
const SEL = [
  { pos: 'right-[-20%] top-[-10%] w-[60%]', depth: 8, opacity: 0.1, blur: 2.5, rot: 14, amp: '10px', dur: '11s', delay: '-3s' },
  { pos: 'left-[-12%] top-[35%] w-[50%]', depth: 16, opacity: 0.13, blur: 1.2, rot: -28, amp: '14px', dur: '9s', delay: '-6s' },
  { pos: 'right-[-10%] top-[60%] w-[50%]', depth: 26, opacity: 0.17, blur: 0, rot: 200, amp: '18px', dur: '8s', delay: '-1s' },
  { pos: 'left-[-10%] top-[-14%] w-[40%]', depth: 38, opacity: 0.2, blur: 0, rot: -70, amp: '16px', dur: '7s', delay: '-4s' },
]

const BLOB = 'M40 110C20 50 90 10 150 35C200 55 230 20 280 10C340 0 390 40 385 95C382 140 395 175 345 210C300 240 250 250 215 225C180 200 150 240 100 235C40 228 55 160 40 110Z'

// Kelas input kaca: transparan, teks putih, garis tepi merah muda saat error
const kelasInputKaca = (error) =>
  `w-full rounded-2xl border bg-white/10 px-5 py-3.5 text-base text-white outline-none backdrop-blur-sm transition placeholder:text-white/50 focus:bg-white/15 focus:ring-4 ${
    error ? 'border-darah-300 focus:ring-darah-300/30' : 'border-white/25 focus:border-white/60 focus:ring-white/15'
  }`

export default function Masuk() {
  const { petugas, login } = useAuth()
  const navigate = useNavigate()
  const lokasi = useLocation()
  const rootRef = useRef(null)
  const [form, setForm] = useState({ email: '', password: '' })
  const [errors, setErrors] = useState({})
  const [pesan, setPesan] = useState('')
  const [memuat, setMemuat] = useState(false)

  // Latar bergeser mengikuti kursor (pola yang sama dengan HeroDonor)
  useEffect(() => {
    const root = rootRef.current
    if (!root) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    const berdepth = [...root.querySelectorAll('[data-depth]')]
    const target = { x: 0, y: 0 }
    const cur = { x: 0, y: 0 }
    let raf = 0

    function tick() {
      raf = 0
      cur.x += (target.x - cur.x) * 0.085
      cur.y += (target.y - cur.y) * 0.085
      for (const el of berdepth) {
        const d = Number(el.dataset.depth)
        el.style.transform = `translate3d(${cur.x * d}px, ${cur.y * d * 0.8}px, 0)`
      }
      if (Math.abs(target.x - cur.x) > 0.001 || Math.abs(target.y - cur.y) > 0.001) raf = requestAnimationFrame(tick)
    }
    const bangun = () => { if (!raf) raf = requestAnimationFrame(tick) }

    function onMove(e) {
      const r = root.getBoundingClientRect()
      target.x = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width) * 2 - 1))
      target.y = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height) * 2 - 1))
      bangun()
    }
    function onLeave() {
      target.x = target.y = 0
      bangun()
    }

    root.addEventListener('pointermove', onMove)
    root.addEventListener('pointerleave', onLeave)
    return () => {
      root.removeEventListener('pointermove', onMove)
      root.removeEventListener('pointerleave', onLeave)
      cancelAnimationFrame(raf)
    }
  }, [])

  if (petugas) return <Navigate to="/dashboard" replace />

  async function kirim(e) {
    e.preventDefault()
    setMemuat(true)
    setErrors({})
    setPesan('')
    try {
      await login(form.email, form.password)
      navigate(lokasi.state?.dari ?? '/dashboard', { replace: true })
    } catch (err) {
      setErrors(err.errors ?? {})
      setPesan(err.message)
    } finally {
      setMemuat(false)
    }
  }

  return (
    // h-svh + overflow-hidden: halaman selalu setinggi layar, tidak bisa di-scroll
    <div ref={rootRef} className="relative isolate h-svh overflow-hidden bg-[#70100f] text-white">
      {/* Latar: gugus sel darah */}
      {SEL.map((c, i) => (
        <div key={i} data-depth={c.depth} className={`pointer-events-none absolute -z-10 ${c.pos}`} style={{ opacity: c.opacity }}>
          <img
            src={selSrc}
            alt=""
            aria-hidden="true"
            className="melayang w-full"
            style={{ filter: c.blur ? `blur(${c.blur}px)` : undefined, rotate: `${c.rot}deg`, '--amp': c.amp, animationDuration: c.dur, animationDelay: c.delay }}
          />
        </div>
      ))}

      {/* Latar: gumpalan merah muda */}
      <div data-depth="20" className="pointer-events-none absolute -top-10 -left-24 -z-10 w-[55%] max-w-[720px]">
        <svg viewBox="0 0 420 260" aria-hidden="true" className="melayang w-full" style={{ '--amp': '14px', animationDuration: '10s' }}>
          <path d={BLOB} fill="#9a2a28" opacity="0.5" />
        </svg>
      </div>
      <div data-depth="30" className="pointer-events-none absolute -right-24 bottom-[-6%] -z-10 w-[45%] max-w-[640px]">
        <svg viewBox="0 0 420 260" aria-hidden="true" className="melayang w-full" style={{ '--amp': '16px', animationDuration: '12s', animationDelay: '-5s', rotate: '165deg' }}>
          <path d={BLOB} fill="#9a2a28" opacity="0.32" />
        </svg>
      </div>

      {/* Logo melayang di kiri atas, tidak ikut memakan tinggi layar */}
      <header className="absolute top-0 left-0 z-20 px-6 pt-6 sm:px-10 lg:px-[5vw]">
        <Logo />
      </header>

      {/* Kartu login kaca tepat di tengah layar */}
      <main className="relative z-10 flex h-full items-center justify-center px-6 py-20">
        <div className="kartu-muncul w-full max-w-[540px] rounded-[32px] border border-white/20 bg-white/10 p-8 shadow-[0_30px_60px_-20px_rgba(20,0,0,0.6)] backdrop-blur-xl sm:p-10">
          {/* animationDelay membuat isi kartu muncul berurutan setelah kartunya */}
          <h1
            className="isi-muncul text-center font-display text-4xl font-extrabold tracking-tight judul-timbul-kecil sm:text-5xl"
            style={{ animationDelay: '0.25s' }}
          >
            Masuk
          </h1>
          <p className="isi-muncul mt-3 text-center text-lg text-white/80" style={{ animationDelay: '0.35s' }}>
            Kelola permintaan, stok kantong, dan donasi.
          </p>

          <form onSubmit={kirim} noValidate className="mt-8 space-y-5">
            {pesan && <ErrorAlert error={pesan} />}

            <label className="isi-muncul block" style={{ animationDelay: '0.45s' }}>
              <span className="mb-2 block text-base font-semibold text-white/90">Email</span>
              <input
                className={kelasInputKaca(errors.email)}
                type="email"
                placeholder="nama@darahkita.test"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                autoComplete="username"
              />
              {errors.email && <span className="mt-2 block text-sm font-medium text-amber-200">{errors.email}</span>}
            </label>

            <label className="isi-muncul block" style={{ animationDelay: '0.55s' }}>
              <span className="mb-2 block text-base font-semibold text-white/90">Password</span>
              <input
                className={kelasInputKaca(errors.password)}
                type="password"
                placeholder="••••••••"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                autoComplete="current-password"
              />
              {errors.password && <span className="mt-2 block text-sm font-medium text-amber-200">{errors.password}</span>}
            </label>

            {/* Tombol dibungkus div supaya animasi muncul tidak bentrok dengan efek hover tombol-timbul */}
            <div className="isi-muncul" style={{ animationDelay: '0.65s' }}>
              <button className="tombol-timbul w-full rounded-2xl bg-white py-3.5 text-lg text-darah-700 disabled:opacity-60" disabled={memuat}>
                {memuat ? 'Memeriksa...' : 'Masuk'}
              </button>
            </div>

            <p
              className="isi-muncul rounded-2xl border border-white/15 bg-white/5 p-3.5 text-center text-[15px] text-white/80"
              style={{ animationDelay: '0.75s' }}
            >
              Akun demo: <b className="text-white">dewi@darahkita.test</b> / <b className="text-white">password123</b>
            </p>
          </form>
        </div>
      </main>
    </div>
  )
}
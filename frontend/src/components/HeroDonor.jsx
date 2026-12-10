import { useEffect, useRef } from 'react'
import { Link } from 'react-router'
import armSrc from '../assets/hero/arm.webp'
import bagSrc from '../assets/hero/bag.webp'
import kilauHatiSrc from '../assets/hero/kilau-hati.webp'
import selSrc from '../assets/hero/sel.webp'

/**
 * Hero beranda: lengan + selang berbentuk hati di atas, kantong darah di tangan di bawah.
 * Satu panggung ilustrasi yang menyambung saat di-scroll; semua lapisan melayang dan
 * bergerak mengikuti kursor. Lengan dan kantong berputar dari titik sambungan selang,
 * jadi sambungannya tidak pernah terputus.
 */

// Titik sambungan selang pada kanvas ilustrasi 439 x 643 (pusat putaran lengan & kantong)
const PIVOT = '47.2% 38.9%'

// Garis kilau di sekitar kantong: [x1, y1, x2, y2] pada kanvas 439 x 643
const KILAU = [
  [66, 279, 88, 303],
  [66, 299, 82, 311],
  [111, 256, 123, 281],
  [105, 270, 116, 287],
  [125, 266, 130, 280],
  [233, 305, 250, 293],
  [235, 311, 253, 302],
  [240, 315, 275, 303],
]

// Gugus sel darah (dari PDF) sebagai lapisan latar dengan kedalaman berbeda
const SEL = [
  { pos: 'left-[-30%] top-[-4%] w-[95%]', depth: 8, opacity: 0.1, blur: 2.5, rot: -14, amp: '10px', dur: '11s', delay: '-3s' },
  { pos: 'left-[38%] top-[34%] w-[80%]', depth: 16, opacity: 0.13, blur: 1.2, rot: 28, amp: '14px', dur: '9s', delay: '-6s' },
  { pos: 'left-[-22%] top-[58%] w-[85%]', depth: 26, opacity: 0.17, blur: 0, rot: 160, amp: '18px', dur: '8s', delay: '-1s' },
  { pos: 'left-[52%] top-[-10%] w-[62%]', depth: 38, opacity: 0.22, blur: 0, rot: 70, amp: '16px', dur: '7s', delay: '-4s' },
]

const BLOB = 'M40 110C20 50 90 10 150 35C200 55 230 20 280 10C340 0 390 40 385 95C382 140 395 175 345 210C300 240 250 250 215 225C180 200 150 240 100 235C40 228 55 160 40 110Z'

export default function HeroDonor({ stok }) {
  const rootRef = useRef(null)

  useEffect(() => {
    const root = rootRef.current
    if (!root) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    const q = (n) => root.querySelector(`[data-lapis="${n}"]`)
    const panggung = q('panggung')
    const arm = q('arm')
    const bag = q('bag')
    const berdepth = [...root.querySelectorAll('[data-depth]')]

    const target = { x: 0, y: 0, hb: 0, ha: 0 }
    const cur = { x: 0, y: 0, hb: 0, ha: 0, s: 0.5 }
    let raf = 0

    function tick() {
      raf = 0
      cur.x += (target.x - cur.x) * 0.085
      cur.y += (target.y - cur.y) * 0.085
      cur.hb += (target.hb - cur.hb) * 0.1
      cur.ha += (target.ha - cur.ha) * 0.1

      // posisi scroll: 0 saat hero baru masuk layar, 1 saat hampir lewat
      const r = root.getBoundingClientRect()
      const s = Math.min(1, Math.max(0, (window.innerHeight * 0.55 - r.top) / r.height))
      cur.s += (s - cur.s) * 0.12

      const { x, y } = cur
      const geser = (cur.s - 0.5) * -1

      panggung.style.transform = `translate3d(${x * 12}px, ${y * 9 + geser * 36}px, 0)`

      // kantong & tangan berayun seperti menggantung di selang; makin kuat saat disentuh kursor
      const kb = 1 + cur.hb * 0.9
      bag.style.transform =
        `perspective(1100px) translateZ(${cur.hb * 42}px) rotateX(${-y * 5 * kb}deg) rotateY(${x * 8 * kb}deg) rotateZ(${-x * 3.2 * kb}deg)`
      const ka = 1 + cur.ha * 0.9
      arm.style.transform =
        `perspective(1100px) translateZ(${cur.ha * 26}px) rotateX(${-y * 3 * ka}deg) rotateY(${x * 5 * ka}deg) rotateZ(${x * 1.6 * ka}deg)`

      for (const el of berdepth) {
        const d = Number(el.dataset.depth)
        el.style.transform = `translate3d(${x * d}px, ${y * d * 0.8 + geser * d * 5}px, 0)`
      }

      const bergerak =
        Math.abs(target.x - cur.x) > 0.001 || Math.abs(target.y - cur.y) > 0.001 ||
        Math.abs(target.hb - cur.hb) > 0.002 || Math.abs(target.ha - cur.ha) > 0.002 ||
        Math.abs(s - cur.s) > 0.0005
      if (bergerak) raf = requestAnimationFrame(tick)
    }
    const bangun = () => { if (!raf) raf = requestAnimationFrame(tick) }

    function setHover(el, aktif) {
      const nilai = aktif ? '1' : '0'
      if (el.dataset.hover !== nilai) el.dataset.hover = nilai
    }

    function onMove(e) {
      const r = root.getBoundingClientRect()
      target.x = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width) * 2 - 1))
      target.y = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height) * 2 - 1))

      const p = panggung.getBoundingClientRect()
      const u = (e.clientX - p.left) / p.width
      const v = (e.clientY - p.top) / p.height
      const diBag = u > 0.08 && u < 0.72 && v > 0.42 && v <= 1.02
      const diArm = (u > 0.58 && v < 0.55) || (u > 0.36 && u < 0.7 && v < 0.4)
      target.hb = diBag ? 1 : 0
      target.ha = diArm ? 1 : 0
      setHover(bag, diBag)
      setHover(arm, diArm)
      bangun()
    }
    function onLeave() {
      target.x = target.y = target.hb = target.ha = 0
      setHover(bag, false)
      setHover(arm, false)
      bangun()
    }

    root.addEventListener('pointermove', onMove)
    root.addEventListener('pointerleave', onLeave)
    window.addEventListener('scroll', bangun, { passive: true })
    window.addEventListener('resize', bangun)
    bangun()
    return () => {
      root.removeEventListener('pointermove', onMove)
      root.removeEventListener('pointerleave', onLeave)
      window.removeEventListener('scroll', bangun)
      window.removeEventListener('resize', bangun)
      cancelAnimationFrame(raf)
    }
  }, [])

  return (
    <section
      ref={rootRef}
      aria-label="DarahKita"
      className="relative isolate flex min-h-svh w-full flex-col overflow-hidden bg-[#a8110a] text-white xl:block xl:h-[max(100svh,clamp(960px,82vw,1400px))]"
    >
      {/* Latar: gugus sel darah (dari PDF) pada empat kedalaman */}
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

      {/* Latar: gumpalan merah muda yang ikut melayang */}
      <div data-depth="20" className="pointer-events-none absolute -top-8 -right-24 -z-10 w-[62%] max-w-[760px] xl:top-[-2%] xl:right-[-6%] xl:w-[46%]">
        <svg viewBox="0 0 420 260" aria-hidden="true" className="melayang w-full" style={{ '--amp': '14px', animationDuration: '10s' }}>
          <path d={BLOB} fill="#d83c3d" opacity="0.5" />
        </svg>
      </div>
      <div data-depth="30" className="pointer-events-none absolute bottom-[8%] -left-24 -z-10 hidden w-[34%] xl:block">
        <svg viewBox="0 0 420 260" aria-hidden="true" className="melayang w-full" style={{ '--amp': '16px', animationDuration: '12s', animationDelay: '-5s', rotate: '165deg' }}>
          <path d={BLOB} fill="#d83c3d" opacity="0.32" />
        </svg>
      </div>

      {/* Blok teks 1: judul */}
      <div className="relative z-10 px-6 pt-32 sm:px-10 xl:absolute xl:top-0 xl:left-0 xl:w-[52%] xl:px-[6vw] xl:pt-[17vh]">
        <div data-depth="6">
          <h1 className="melayang font-display text-[clamp(48px,7vw,112px)] leading-[0.98] font-extrabold tracking-tight uppercase" style={{ '--amp': '7px', animationDuration: '8s' }}>
            <span className="judul-timbul block">Darah</span>
            <span className="judul-timbul block">Kita</span>
          </h1>
        </div>
        <p className="melayang mt-6 max-w-xs text-sm leading-snug font-semibold tracking-[0.18em] uppercase text-shadow-timbul" style={{ '--amp': '5px', animationDuration: '9s', animationDelay: '-2s' }}>
          Blood donors are silent heroes.
        </p>
        <p className="mt-4 max-w-md text-[15px] leading-relaxed text-white/85">
          Pantau stok per golongan, ajukan permintaan, dan pastikan setiap kantong teralokasi tanpa ganda.
        </p>
        <div className="mt-8 flex flex-wrap gap-4">
          <Link to="/ajukan" className="tombol-timbul bg-white text-sm text-darah-700">
            Ajukan Permintaan
          </Link>
          <a href="#syarat" className="tombol-timbul border-2 border-white/80 bg-darah-800/40 text-sm text-white">
            Daftar Jadi Pendonor
          </a>
        </div>
      </div>

      {/* Blok teks 2: angka stok (di samping kantong saat di-scroll) */}
      <div className="relative z-10 mt-12 px-6 pb-10 sm:px-10 xl:absolute xl:top-[66%] xl:left-0 xl:mt-0 xl:w-[36%] xl:px-[6vw] xl:pb-0">
        <dl className="flex flex-wrap gap-x-10 gap-y-6 xl:flex-col xl:gap-y-6">
          {[
            { nilai: stok ? stok.total : '–', label: 'Kantong tersedia', amp: '6px', dur: '7s', delay: '0s' },
            { nilai: stok ? stok.golongan.length : 8, label: 'Golongan terpantau', amp: '8px', dur: '8.5s', delay: '-3s' },
            { nilai: '10 dtk', label: 'Pembaruan otomatis', amp: '7px', dur: '9.5s', delay: '-5s' },
          ].map((s) => (
            <div key={s.label} data-depth="9">
              <div className="melayang flex flex-col-reverse" style={{ '--amp': s.amp, animationDuration: s.dur, animationDelay: s.delay }}>
                <dt className="mt-1 text-sm font-medium text-white/85">{s.label}</dt>
                <dd className="font-display text-4xl leading-none font-bold judul-timbul-kecil">{s.nilai}</dd>
              </div>
            </div>
          ))}
        </dl>
      </div>

      {/* Panggung ilustrasi: lengan + selang di atas, kantong di tangan di bawah, menyambung saat di-scroll */}
      <div
        data-lapis="panggung"
        className="relative mt-4 mr-[-3%] mb-[-24px] ml-auto w-[min(96%,540px)] max-xl:[mask-image:linear-gradient(to_bottom,transparent,black_9%)] xl:absolute xl:top-[-24px] xl:right-[7%] xl:m-0 xl:h-[calc(100%+48px)] xl:w-auto"
        style={{ aspectRatio: '439 / 643' }}
      >
        <div className="melayang absolute inset-0" style={{ '--amp': '9px', animationDuration: '7.5s' }}>
          {/* Lengan + selang hati (di bawah kantong supaya bayangan sambungan tidak menimpa konektor) */}
          <div data-lapis="arm" data-hover="0" className="kelompok absolute inset-0 z-[1]" style={{ transformOrigin: PIVOT, willChange: 'transform' }}>
            <div className="ayun-lengan absolute inset-0" style={{ transformOrigin: PIVOT }}>
              <img src={armSrc} alt="" aria-hidden="true" className="timbul absolute inset-0 size-full select-none" draggable="false" />
              <img src={kilauHatiSrc} alt="" aria-hidden="true" className="denyut absolute inset-0 size-full select-none" draggable="false" />
            </div>
          </div>

          {/* Kantong darah + kedua tangan */}
          <div data-lapis="bag" data-hover="0" className="kelompok absolute inset-0 z-[2]" style={{ transformOrigin: PIVOT, willChange: 'transform' }}>
            <div className="ayun-kantong absolute inset-0" style={{ transformOrigin: PIVOT }}>
              <img
                src={bagSrc}
                alt="Dua tangan menengadah memegang kantong darah"
                className="timbul absolute inset-0 size-full select-none"
                draggable="false"
              />
              <svg viewBox="0 0 439 643" aria-hidden="true" className="absolute inset-0 size-full overflow-visible">
                <g stroke="#fff" strokeWidth="3.4" strokeLinecap="round">
                  {KILAU.map(([x1, y1, x2, y2], i) => {
                    const px = x2 - x1
                    const py = y2 - y1
                    const n = Math.hypot(px, py)
                    return (
                      <line
                        key={i}
                        className="kedip"
                        x1={x1} y1={y1} x2={x2} y2={y2}
                        style={{ '--kx': `${(px / n) * 4}px`, '--ky': `${(py / n) * 4}px`, animationDelay: `${-i * 0.37}s` }}
                      />
                    )
                  })}
                </g>
              </svg>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router'
import { useAuth } from '../context/AuthContext.jsx'
import Logo from '../components/Logo.jsx'

const kelasNav = ({ isActive }) => `font-medium transition ${isActive ? 'text-darah-700' : 'text-stone-700 hover:text-darah-700'}`

export default function PublicLayout() {
  const { petugas } = useAuth()
  const { pathname } = useLocation()
  const beranda = pathname === '/'
  const [turun, setTurun] = useState(false)

  // Di beranda navbar melayang transparan di atas hero; setelah di-scroll jadi bar kaca
  useEffect(() => {
    if (!beranda) return
    const cek = () => setTurun(window.scrollY > 40)
    cek()
    window.addEventListener('scroll', cek, { passive: true })
    return () => window.removeEventListener('scroll', cek)
  }, [beranda])

  const terang = beranda && !turun // teks putih di atas latar merah

  const kelasLink = ({ isActive }) =>
    beranda
      ? `font-semibold transition ${terang ? (isActive ? 'text-white' : 'text-white/80 hover:text-white') : isActive ? 'text-darah-700' : 'text-stone-700 hover:text-darah-700'}`
      : kelasNav({ isActive })
  const kelasA = beranda
    ? `font-semibold transition ${terang ? 'text-white/80 hover:text-white' : 'text-stone-700 hover:text-darah-700'}`
    : 'font-medium text-stone-700 hover:text-darah-700'

  return (
    <div className="min-h-screen">
      <header
        className={
          beranda
            ? `fixed inset-x-0 top-0 z-50 transition duration-300 ${terang ? 'bg-transparent' : 'bg-white/85 shadow-[0_10px_30px_-12px_rgba(60,0,0,0.35)] backdrop-blur-md'}`
            : ''
        }
      >
        <div
          className={`mx-auto flex items-center justify-between gap-4 py-5 ${
            beranda ? 'max-w-none px-6 sm:px-10 xl:px-[6vw]' : 'max-w-[1440px] px-5 sm:px-10 lg:px-16'
          } ${terang ? 'text-white' : ''}`}
        >
          <Logo />
          <nav className="hidden items-center gap-9 md:flex">
            <NavLink to="/" end className={kelasLink}>Beranda</NavLink>
            <a href="/#stok" className={kelasA}>Cek Stok</a>
            <NavLink to="/ajukan" className={kelasLink}>Ajukan Permintaan</NavLink>
            <a href="/#syarat" className={kelasA}>Syarat Donor</a>
          </nav>
          <Link
            to={petugas ? '/dashboard' : '/masuk'}
            className={terang ? 'tombol-timbul bg-white px-6 py-2.5 text-darah-700' : 'tombol-utama px-6'}
          >
            {petugas ? 'Dashboard' : 'Masuk'}
          </Link>
        </div>
      </header>
      <Outlet />
      <footer
        className={
          beranda
            ? 'border-t border-darah-100 bg-latar py-8 text-center text-sm text-stone-500'
            : 'mt-20 border-t border-darah-100 py-8 text-center text-sm text-stone-500'
        }
      >
        DarahKita · Proyek Akhir Pemrograman Web — Departemen Teknologi Informasi ITS
      </footer>
    </div>
  )
}

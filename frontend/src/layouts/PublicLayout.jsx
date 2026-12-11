import { Link, Outlet, useLocation } from 'react-router'
import { useAuth } from '../context/AuthContext.jsx'
import Logo from '../components/Logo.jsx'

export default function PublicLayout() {
  const { petugas } = useAuth()
  const { pathname } = useLocation()
  const beranda = pathname === '/'

  // Di beranda navbar transparan di atas hero dan ikut tergulung ke atas saat di-scroll
  // (tidak ada lagi bar putih yang menempel di atas layar)
  const terang = beranda // teks putih di atas latar merah

  return (
    <div className="min-h-screen">
      <header className={beranda ? 'absolute inset-x-0 top-0 z-50 bg-transparent' : ''}>
        <div
          className={`mx-auto flex items-center justify-between gap-4 py-5 ${
            beranda ? 'max-w-none px-6 sm:px-10 xl:px-[6vw]' : 'max-w-[1440px] px-5 sm:px-10 lg:px-16'
          } ${terang ? 'text-white' : ''}`}
        >
          <Logo />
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
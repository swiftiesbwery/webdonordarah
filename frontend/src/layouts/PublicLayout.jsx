import { Link, NavLink, Outlet } from 'react-router'
import { useAuth } from '../context/AuthContext.jsx'
import Logo from '../components/Logo.jsx'

const kelasNav = ({ isActive }) => `font-medium transition ${isActive ? 'text-darah-700' : 'text-stone-700 hover:text-darah-700'}`

export default function PublicLayout() {
  const { petugas } = useAuth()
  return (
    <div className="min-h-screen">
      <header className="mx-auto flex max-w-[1440px] items-center justify-between gap-4 px-5 py-5 sm:px-10 lg:px-16">
        <Logo />
        <nav className="hidden items-center gap-9 md:flex">
          <NavLink to="/" end className={kelasNav}>Beranda</NavLink>
          <a href="/#stok" className="font-medium text-stone-700 hover:text-darah-700">Cek Stok</a>
          <NavLink to="/ajukan" className={kelasNav}>Ajukan Permintaan</NavLink>
          <a href="/#syarat" className="font-medium text-stone-700 hover:text-darah-700">Syarat Donor</a>
        </nav>
        <Link to={petugas ? '/dashboard' : '/masuk'} className="tombol-utama px-6">
          {petugas ? 'Dashboard' : 'Masuk'}
        </Link>
      </header>
      <Outlet />
      <footer className="mt-20 border-t border-darah-100 py-8 text-center text-sm text-stone-500">
        DarahKita · Proyek Akhir Pemrograman Web — Departemen Teknologi Informasi ITS
      </footer>
    </div>
  )
}

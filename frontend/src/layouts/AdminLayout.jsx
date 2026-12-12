import { useState } from 'react'
import { Link, Navigate, NavLink, Outlet, useLocation } from 'react-router'
import { useAuth } from '../context/AuthContext.jsx'
import Icon from '../components/Icon.jsx'
import Logo from '../components/Logo.jsx'
import NotifUrgent from '../components/NotifUrgent.jsx'
import { inisial } from '../lib/format.js'

const MENU = [
  { to: '/dashboard', label: 'Dashboard', icon: 'dashboard' },
  { to: '/permintaan', label: 'Permintaan', icon: 'permintaan' },
  { to: '/stok', label: 'Stok Kantong', icon: 'box' },
  { to: '/pendonor', label: 'Pendonor', icon: 'users' },
  { to: '/donasi/baru', label: 'Catat Donasi', icon: 'plus' },
]

function Sidebar({ onNavigasi }) {
  const { petugas, logout } = useAuth()
  return (
    <div className="flex h-full flex-col px-5 py-7">
      <div className="px-2">
        <Logo to="/dashboard" />
      </div>

      <nav className="mt-9 space-y-1.5">
        {MENU.map((m) => (
          <NavLink
            key={m.to}
            to={m.to}
            end={m.to === '/donasi/baru'}
            onClick={onNavigasi}
            className={({ isActive }) =>
              `flex items-center gap-3.5 rounded-xl px-4 py-3 text-[17px] transition ${
                isActive ? 'bg-darah-100 font-semibold text-darah-800' : 'text-stone-700 hover:bg-stone-100'
              }`
            }
          >
            <Icon name={m.icon} className="size-5" />
            {m.label}
          </NavLink>
        ))}
      </nav>

      <div className="mt-auto space-y-5 pt-8">
        <div className="relative overflow-hidden rounded-2xl border border-darah-200 bg-linear-to-br from-darah-50 to-darah-100 p-5">
          <p className="font-bold">Butuh darah segera?</p>
          <p className="mt-1 max-w-[150px] text-sm leading-snug text-stone-600">Catat permintaan darurat dalam satu langkah.</p>
          <Link to="/permintaan/baru" onClick={onNavigasi} className="relative z-10 mt-3 inline-block rounded-lg bg-darah-700 px-3.5 py-2 text-sm font-semibold text-white hover:bg-darah-800">
            Permintaan baru
          </Link>
          <svg viewBox="0 0 60 80" className="absolute -right-1 -bottom-3 w-16" aria-hidden="true">
            <path d="M30 2 C30 2 58 38 58 54 A28 28 0 0 1 2 54 C2 38 30 2 30 2Z" fill="#d93a4e" />
            <path d="M16 54 Q16 66 26 71" fill="none" stroke="rgba(255,255,255,.55)" strokeWidth="4" strokeLinecap="round" />
          </svg>
        </div>

        <div className="flex items-center gap-3 px-1">
          <span className="grid size-11 place-items-center rounded-full bg-darah-100 font-bold text-darah-700">{inisial(petugas?.nama)}</span>
          <div className="min-w-0 flex-1">
            <p className="truncate font-semibold">{petugas?.nama}</p>
            <p className="text-sm text-stone-500">Petugas UDD</p>
          </div>
          <button onClick={logout} className="rounded-lg p-2 text-stone-500 hover:bg-stone-100 hover:text-darah-700" title="Keluar" aria-label="Keluar">
            <Icon name="logout" className="size-5" />
          </button>
        </div>
      </div>
    </div>
  )
}

/** Kerangka halaman petugas. Jika belum login, arahkan ke /masuk. */
export default function AdminLayout() {
  const { petugas } = useAuth()
  const lokasi = useLocation()
  const [menuTerbuka, setMenuTerbuka] = useState(false)

  if (!petugas) return <Navigate to="/masuk" replace state={{ dari: lokasi.pathname }} />

  return (
    <div className="min-h-screen lg:flex">
      <aside className="hidden w-[272px] shrink-0 border-r border-stone-200/80 bg-white lg:block">
        <div className="sticky top-0 h-screen overflow-y-auto">
          <Sidebar />
        </div>
      </aside>

      <div className="min-w-0 flex-1">
      {/* Navigasi mobile */}
      <header className="sticky top-0 z-20 flex items-center justify-between border-b border-stone-200 bg-white/90 px-4 py-3 backdrop-blur lg:hidden">
        <Logo to="/dashboard" />
        <button onClick={() => setMenuTerbuka(true)} className="rounded-lg p-2 hover:bg-stone-100" aria-label="Buka menu">
          <Icon name="menu" className="size-6" />
        </button>
      </header>
      {menuTerbuka && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-stone-900/40" onClick={() => setMenuTerbuka(false)} />
          <aside className="absolute inset-y-0 left-0 w-[280px] bg-white">
            <Sidebar onNavigasi={() => setMenuTerbuka(false)} />
          </aside>
        </div>
      )}

      <main className="mx-auto max-w-[1320px] px-4 py-6 sm:px-8 lg:py-8">
        <Outlet />
      </main>
      <NotifUrgent />
      </div>
    </div>
  )
}

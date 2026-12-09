import { Link } from 'react-router'

export default function NotFound() {
  return (
    <div className="grid min-h-screen place-items-center px-6 text-center">
      <div>
        <p className="text-7xl font-extrabold text-darah-600">404</p>
        <h1 className="mt-3 text-2xl font-bold">Halaman tidak ditemukan</h1>
        <Link to="/" className="tombol-utama mt-6">Kembali ke beranda</Link>
      </div>
    </div>
  )
}

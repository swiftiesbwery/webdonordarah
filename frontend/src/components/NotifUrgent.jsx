import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { api } from '../lib/api.js'
import Icon from './Icon.jsx'

/**
 * Bubble notifikasi di kanan atas halaman petugas.
 * Muncul bila stok untuk permintaan URGENT yang masih aktif kurang atau menipis
 * (data dari GET /api/permintaan/peringatan-urgent, dicek ulang tiap 30 detik).
 * Bila ditutup, tidak muncul lagi sampai kondisinya berubah (misalnya kekurangan bertambah).
 */
const INTERVAL_MS = 30000
const KUNCI_TUTUP = 'darahkita_notif_urgent_ditutup'

export default function NotifUrgent() {
  const [data, setData] = useState(null)
  const [ditutup, setDitutup] = useState(() => sessionStorage.getItem(KUNCI_TUTUP))

  useEffect(() => {
    let aktif = true
    async function muat() {
      try {
        const hasil = await api('/permintaan/peringatan-urgent')
        if (aktif) setData(hasil)
      } catch {
        // diam saja: notifikasi tambahan tidak boleh mengganggu halaman utama
      }
    }
    muat()
    const timer = setInterval(muat, INTERVAL_MS)
    return () => {
      aktif = false
      clearInterval(timer)
    }
  }, [])

  const daftar = data?.peringatan ?? []
  if (daftar.length === 0) return null

  const tandaKondisi = daftar.map((p) => `${p.golonganId}:${p.tingkat}:${p.dibutuhkan}:${p.stok}`).join('|')
  if (ditutup === tandaKondisi) return null

  function tutup() {
    sessionStorage.setItem(KUNCI_TUTUP, tandaKondisi)
    setDitutup(tandaKondisi)
  }

  const adaKurang = daftar.some((p) => p.tingkat === 'KURANG')

  return (
    <div
      role="alert"
      className="kartu-muncul fixed top-4 right-4 z-50 w-[min(400px,calc(100vw-2rem))] rounded-2xl bg-darah-700 p-4 text-white shadow-[0_18px_40px_-12px_rgba(60,5,12,0.6)]"
    >
      <div className="flex items-start gap-3">
        <span className="grid size-9 shrink-0 place-items-center rounded-full bg-white text-darah-700">
          <Icon name="alert" className="size-5" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-bold">{adaKurang ? 'Stok kurang untuk permintaan urgent' : 'Stok urgent hampir habis'}</p>
          <p className="text-sm text-white/80">{data.jumlahUrgentAktif} permintaan urgent masih aktif. Segera restock.</p>
        </div>
        <button onClick={tutup} className="rounded-lg p-1.5 text-white/80 hover:bg-white/15 hover:text-white" aria-label="Tutup notifikasi">
          <Icon name="x" className="size-4" />
        </button>
      </div>

      <ul className="mt-3 space-y-2">
        {daftar.map((p) => (
          <li key={p.golonganId} className="rounded-xl bg-white/12 px-3 py-2 text-sm">
            <p className="font-semibold">
              {p.golongan}{' '}
              {p.tingkat === 'KURANG' ? `kurang ${p.kekurangan} kantong` : `sisa ${p.sisaSetelahDipenuhi} setelah urgent dipenuhi`}
            </p>
            <p className="text-white/75">
              Butuh {p.dibutuhkan}, stok {p.stok}
              {p.tingkat === 'MENIPIS' ? `, batas aman ${p.stokMinimum}` : ''} · {p.permintaan.map((r) => r.kode).join(', ')}
            </p>
          </li>
        ))}
      </ul>

      <div className="mt-3 flex gap-2">
        <Link to="/permintaan" className="flex-1 rounded-lg bg-white px-3 py-2 text-center text-sm font-semibold text-darah-800 hover:bg-darah-50">
          Buka antrian
        </Link>
        <Link to="/stok" className="flex-1 rounded-lg border border-white/50 px-3 py-2 text-center text-sm font-semibold hover:bg-white/10">
          Cek stok
        </Link>
      </div>
    </div>
  )
}

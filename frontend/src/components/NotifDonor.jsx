import { useEffect, useState } from 'react'
import { api } from '../lib/api.js'
import Icon from './Icon.jsx'

/**
 * Bubble ajakan donor di halaman Syarat Donor (halaman yang dibuka dari "Daftar Jadi Pendonor").
 * Satu bubble untuk setiap golongan darah yang dibutuhkan segera (permintaan urgent aktif),
 * isinya dua baris pendek tanpa jumlah kantong. Data dari GET /api/stok/dibutuhkan (tanpa login),
 * dicek ulang tiap 30 detik. Bubble yang ditutup tidak muncul lagi selama tab masih terbuka.
 */
const INTERVAL_MS = 30000
const KUNCI_TUTUP = 'darahkita_notif_donor_ditutup'

const bacaDitutup = () => {
  try {
    return JSON.parse(sessionStorage.getItem(KUNCI_TUTUP)) ?? []
  } catch {
    return []
  }
}

export default function NotifDonor() {
  const [daftar, setDaftar] = useState([])
  const [ditutup, setDitutup] = useState(bacaDitutup)

  useEffect(() => {
    let aktif = true
    async function muat() {
      try {
        const hasil = await api('/stok/dibutuhkan')
        if (aktif) setDaftar(hasil.golongan)
      } catch {
        // diam saja: ajakan ini tambahan, tidak boleh mengganggu halaman utama
      }
    }
    muat()
    const timer = setInterval(muat, INTERVAL_MS)
    return () => {
      aktif = false
      clearInterval(timer)
    }
  }, [])

  function tutup(kode) {
    const baru = [...ditutup, kode]
    sessionStorage.setItem(KUNCI_TUTUP, JSON.stringify(baru))
    setDitutup(baru)
  }

  const tampil = daftar.filter((g) => !ditutup.includes(g.golongan))
  if (tampil.length === 0) return null

  return (
    <div className="fixed top-4 right-4 z-50 flex w-[min(380px,calc(100vw-2rem))] flex-col gap-2.5">
      {tampil.map((g) => (
        <div
          key={g.golongan}
          role="status"
          className="kartu-muncul flex items-center gap-3 rounded-2xl border border-white/30 bg-[#c0393a]/45 px-4 py-3 text-white shadow-[0_10px_30px_-10px_rgba(40,0,0,0.6)] backdrop-blur-md"
        >
          <span className="text-2xl leading-none" aria-hidden="true">⚠️</span>
          <p className="min-w-0 flex-1 leading-snug">
            <span className="block font-bold whitespace-nowrap">Dibutuhkan donor darah {g.golongan.replace('-', '−')}</span>
            <span className="block text-sm text-white/90">Yuk, daftarkan diri kamu!</span>
          </p>
          <button
            onClick={() => tutup(g.golongan)}
            className="rounded-lg p-1 text-white/70 hover:bg-white/15 hover:text-white"
            aria-label={`Tutup ajakan donor ${g.golongan}`}
          >
            <Icon name="x" className="size-4" />
          </button>
        </div>
      ))}
    </div>
  )
}

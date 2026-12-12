import { useState } from 'react'
import { Link } from 'react-router'
import { api } from '../lib/api.js'
import PermintaanForm from '../components/PermintaanForm.jsx'
import Badge, { GolonganChip, UrgentBadge } from '../components/Badge.jsx'
import Icon from '../components/Icon.jsx'

/** Formulir publik untuk rumah sakit / keluarga pasien (tanpa login) */
export default function AjukanPublik() {
  const [hasil, setHasil] = useState(null)

  async function simpan(payload) {
    const res = await api('/permintaan', { method: 'POST', body: payload })
    setHasil(res.data)
    window.scrollTo({ top: 0 })
  }

  return (
    <main className="mx-auto max-w-3xl px-5 pt-4">
      {hasil ? (
        <div className="kartu p-8 text-center sm:p-12">
          <span className="mx-auto grid size-16 place-items-center rounded-full bg-green-100 text-green-700">
            <Icon name="check" className="size-8" strokeWidth={2.4} />
          </span>
          <h1 className="mt-5 text-3xl font-bold">Permintaan terkirim</h1>
          <p className="mt-2 text-stone-600">Simpan kode berikut. Petugas UDD akan menghubungi nomor kontak Anda.</p>
          <p className="mt-6 text-3xl font-bold tracking-wider text-darah-700">{hasil.kode}</p>
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
            {hasil.kebutuhan.map((k) => (
              <GolonganChip key={k.golonganId} kode={k.golongan} jumlah={k.jumlah} />
            ))}
            <Badge status={hasil.status} />
            {hasil.urgent && <UrgentBadge />}
          </div>
          <div className="mt-8 flex justify-center gap-3">
            <button onClick={() => setHasil(null)} className="tombol-garis">Ajukan lagi</button>
            <Link to="/" className="tombol-utama">Kembali ke beranda</Link>
          </div>
        </div>
      ) : (
        <>
          <h1 className="text-3xl font-bold tracking-tight">Ajukan permintaan darah</h1>
          <p className="mt-2 mb-8 text-stone-600">Untuk rumah sakit atau keluarga pasien. Permintaan akan diverifikasi petugas UDD.</p>
          <PermintaanForm onSubmit={simpan} />
        </>
      )}
    </main>
  )
}

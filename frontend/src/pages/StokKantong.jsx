import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { api } from '../lib/api.js'
import { formatTanggal } from '../lib/format.js'
import { STATUS_KANTONG } from '../lib/status.js'
import { useToast } from '../context/ToastContext.jsx'
import Badge from '../components/Badge.jsx'
import BloodBag from '../components/BloodBag.jsx'
import Icon from '../components/Icon.jsx'
import Pagination from '../components/Pagination.jsx'
import { ErrorAlert, Kosong, Loading } from '../components/StateViews.jsx'

export default function StokKantong() {
  const toast = useToast()
  const [params, setParams] = useSearchParams()
  const filter = {
    q: params.get('q') ?? '',
    golonganId: params.get('golonganId') ?? '',
    status: params.get('status') ?? 'TERSEDIA',
    sort: params.get('sort') ?? 'kedaluwarsa',
    page: Number(params.get('page') ?? 1),
  }
  const [stok, setStok] = useState([])
  const [hasil, setHasil] = useState(null)
  const [memuat, setMemuat] = useState(true)
  const [error, setError] = useState(null)
  const [kataKunci, setKataKunci] = useState(filter.q)
  const [versi, setVersi] = useState(0)

  function setFilter(perubahan) {
    const baru = { ...filter, page: 1, ...perubahan }
    setParams(Object.fromEntries(Object.entries(baru).filter(([k, v]) => v !== '' && !(k === 'page' && v === 1))))
  }

  useEffect(() => {
    api('/golongan').then(setStok).catch(() => {})
  }, [versi])

  useEffect(() => {
    if (kataKunci === filter.q) return
    const t = setTimeout(() => setFilter({ q: kataKunci.trim() }), 400)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kataKunci])

  const queryString = params.toString()
  useEffect(() => {
    let aktif = true
    setMemuat(true)
    api('/kantong', { params: { ...filter, limit: 10 } })
      .then((d) => {
        if (aktif) {
          setHasil(d)
          setError(null)
        }
      })
      .catch((e) => aktif && setError(e))
      .finally(() => aktif && setMemuat(false))
    return () => {
      aktif = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [queryString, versi])

  async function musnahkan(k) {
    try {
      const res = await api(`/kantong/${k.id}/musnahkan`, { method: 'POST' })
      toast(`${k.kode}: ${res.message}`)
      setVersi((v) => v + 1)
    } catch (e) {
      toast(e.message, 'error')
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-4xl font-extrabold tracking-tight">Stok Kantong</h1>
          <p className="mt-2 text-stone-600">Setiap kantong berasal dari satu donasi. Stok = kantong tersedia yang belum kedaluwarsa.</p>
        </div>
        <Link to="/donasi/baru" className="tombol-utama px-6 py-3"><Icon name="plus" className="size-5" /> Catat Donasi</Link>
      </div>

      <div className="grid grid-cols-4 gap-3 lg:grid-cols-8">
        {stok.map((g) => {
          const aktif = String(g.id) === filter.golonganId
          return (
            <button
              key={g.id}
              onClick={() => setFilter({ golonganId: aktif ? '' : String(g.id) })}
              className={`kartu flex flex-col items-center gap-1 px-2 py-4 transition ${aktif ? 'ring-2 ring-darah-500' : 'hover:border-darah-200'}`}
            >
              <BloodBag kode={g.kode} stok={g.stok} status={g.status} className="w-11" />
              <span className="text-lg font-bold">{g.stok}</span>
              <span className="text-xs text-stone-500">min. {g.stokMinimum}</span>
            </button>
          )
        })}
      </div>

      <section className="kartu overflow-hidden">
        <div className="grid gap-4 border-b border-stone-100 p-6 md:grid-cols-[1.5fr_1fr_1fr_1fr]">
          <div className="relative">
            <Icon name="search" className="absolute top-1/2 left-4 size-5 -translate-y-1/2 text-stone-400" />
            <input className="input-dasar pl-12" placeholder="Kode kantong atau nama pendonor" value={kataKunci} onChange={(e) => setKataKunci(e.target.value)} />
          </div>
          <select className="input-dasar" value={filter.golonganId} onChange={(e) => setFilter({ golonganId: e.target.value })}>
            <option value="">Semua golongan</option>
            {stok.map((g) => <option key={g.id} value={g.id}>{g.kode}</option>)}
          </select>
          <select className="input-dasar" value={filter.status} onChange={(e) => setFilter({ status: e.target.value })}>
            {Object.entries(STATUS_KANTONG).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
          </select>
          <select className="input-dasar" value={filter.sort} onChange={(e) => setFilter({ sort: e.target.value })}>
            <option value="kedaluwarsa">Kedaluwarsa terdekat</option>
            <option value="terbaru">Diambil terbaru</option>
          </select>
        </div>

        {error ? (
          <ErrorAlert error={error} className="m-6" onRetry={() => setVersi((v) => v + 1)} />
        ) : memuat && !hasil ? (
          <Loading />
        ) : hasil.data.length === 0 ? (
          <Kosong judul="Tidak ada kantong" teks="Tidak ada kantong yang cocok dengan filter ini." />
        ) : (
          <div className={`overflow-x-auto px-6 ${memuat ? 'opacity-50' : ''}`}>
            <table className="w-full min-w-[820px] text-left">
              <thead>
                <tr className="border-b border-stone-200 text-xs font-semibold tracking-wider text-stone-500 uppercase">
                  <th className="px-2 py-4">Kode</th>
                  <th className="px-2 py-4">Golongan</th>
                  <th className="px-2 py-4">Pendonor</th>
                  <th className="px-2 py-4">Diambil</th>
                  <th className="px-2 py-4">Kedaluwarsa</th>
                  <th className="px-2 py-4">Status</th>
                  <th className="px-2 py-4"></th>
                </tr>
              </thead>
              <tbody>
                {hasil.data.map((k) => (
                  <tr key={k.id} className="border-b border-stone-100 last:border-0">
                    <td className="px-2 py-3.5 font-bold">{k.kode}</td>
                    <td className="px-2 py-3.5"><span className="rounded-lg bg-darah-100 px-2 py-1 text-sm font-bold text-darah-700">{k.golongan}</span> <span className="text-sm text-stone-500">{k.volumeMl} ml</span></td>
                    <td className="px-2 py-3.5">{k.pendonor}</td>
                    <td className="px-2 py-3.5 text-stone-600">{formatTanggal(k.tanggalAmbil)}</td>
                    <td className="px-2 py-3.5">
                      {formatTanggal(k.tanggalKedaluwarsa)}
                      {k.status === 'TERSEDIA' && (
                        <span className={`ml-2 text-sm font-semibold ${k.sisaHari <= 3 ? 'text-darah-700' : k.sisaHari <= 7 ? 'text-amber-700' : 'text-stone-500'}`}>({k.sisaHari} hari)</span>
                      )}
                    </td>
                    <td className="px-2 py-3.5"><Badge jenis="kantong" status={k.status} /></td>
                    <td className="px-2 py-3.5 text-right">
                      {k.permintaan && <Link to={`/permintaan/${k.permintaan.id}`} className="text-sm font-semibold text-darah-700 hover:underline">{k.permintaan.kode}</Link>}
                      {k.status === 'KEDALUWARSA' && (
                        <button onClick={() => musnahkan(k)} className="text-sm font-semibold text-darah-700 hover:underline">Musnahkan</button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {!error && hasil && <Pagination meta={hasil.meta} onChange={(page) => setFilter({ page })} satuan="kantong" />}
      </section>
    </div>
  )
}

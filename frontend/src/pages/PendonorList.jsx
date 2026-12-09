import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { api } from '../lib/api.js'
import { formatTanggal } from '../lib/format.js'
import { useToast } from '../context/ToastContext.jsx'
import { GolonganChip } from '../components/Badge.jsx'
import Icon from '../components/Icon.jsx'
import Modal from '../components/Modal.jsx'
import Pagination from '../components/Pagination.jsx'
import { ErrorAlert, Kosong, Loading } from '../components/StateViews.jsx'

export default function PendonorList() {
  const navigate = useNavigate()
  const toast = useToast()
  const [params, setParams] = useSearchParams()
  const filter = {
    q: params.get('q') ?? '',
    golonganId: params.get('golonganId') ?? '',
    layak: params.get('layak') ?? '',
    sort: params.get('sort') ?? 'nama',
    page: Number(params.get('page') ?? 1),
  }
  const [golongan, setGolongan] = useState([])
  const [hasil, setHasil] = useState(null)
  const [memuat, setMemuat] = useState(true)
  const [error, setError] = useState(null)
  const [kataKunci, setKataKunci] = useState(filter.q)
  const [akanDihapus, setAkanDihapus] = useState(null)
  const [versi, setVersi] = useState(0)

  function setFilter(perubahan) {
    const baru = { ...filter, page: 1, ...perubahan }
    setParams(Object.fromEntries(Object.entries(baru).filter(([k, v]) => v !== '' && !(k === 'page' && v === 1) && !(k === 'sort' && v === 'nama'))))
  }

  useEffect(() => {
    api('/golongan').then(setGolongan).catch(() => {})
  }, [])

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
    api('/pendonor', { params: { ...filter, limit: 10 } })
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

  async function hapus() {
    try {
      const res = await api(`/pendonor/${akanDihapus.id}`, { method: 'DELETE' })
      toast(res.message)
      setVersi((v) => v + 1)
    } catch (e) {
      toast(e.message, 'error')
    } finally {
      setAkanDihapus(null)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-4xl font-extrabold tracking-tight">Pendonor</h1>
          <p className="mt-2 text-stone-600">Data pendonor dan kelayakan donor berdasarkan jeda 60 hari.</p>
        </div>
        <Link to="/pendonor/baru" className="tombol-utama px-6 py-3"><Icon name="plus" className="size-5" /> Tambah Pendonor</Link>
      </div>

      <section className="kartu overflow-hidden">
        <div className="grid gap-4 border-b border-stone-100 p-6 md:grid-cols-[1.6fr_1fr_1fr_1fr]">
          <div className="relative">
            <Icon name="search" className="absolute top-1/2 left-4 size-5 -translate-y-1/2 text-stone-400" />
            <input className="input-dasar pl-12" placeholder="Nama, telepon, atau kode PDN" value={kataKunci} onChange={(e) => setKataKunci(e.target.value)} />
          </div>
          <select className="input-dasar" value={filter.golonganId} onChange={(e) => setFilter({ golonganId: e.target.value })}>
            <option value="">Semua golongan</option>
            {golongan.map((g) => <option key={g.id} value={g.id}>{g.kode}</option>)}
          </select>
          <select className="input-dasar" value={filter.layak} onChange={(e) => setFilter({ layak: e.target.value })}>
            <option value="">Semua kelayakan</option>
            <option value="ya">Boleh donor</option>
            <option value="tidak">Masih masa jeda</option>
          </select>
          <select className="input-dasar" value={filter.sort} onChange={(e) => setFilter({ sort: e.target.value })}>
            <option value="nama">Nama (A–Z)</option>
            <option value="terbaru">Terdaftar terbaru</option>
          </select>
        </div>

        {error ? (
          <ErrorAlert error={error} className="m-6" onRetry={() => setVersi((v) => v + 1)} />
        ) : memuat && !hasil ? (
          <Loading />
        ) : hasil.data.length === 0 ? (
          <Kosong judul="Pendonor tidak ditemukan" teks="Coba kata kunci lain atau tambahkan pendonor baru." />
        ) : (
          <div className={`overflow-x-auto px-6 ${memuat ? 'opacity-50' : ''}`}>
            <table className="w-full min-w-[860px] text-left">
              <thead>
                <tr className="border-b border-stone-200 text-xs font-semibold tracking-wider text-stone-500 uppercase">
                  <th className="px-2 py-4">Pendonor</th>
                  <th className="px-2 py-4">Golongan</th>
                  <th className="px-2 py-4">Telepon</th>
                  <th className="px-2 py-4">Donasi</th>
                  <th className="px-2 py-4">Kelayakan</th>
                  <th className="px-2 py-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {hasil.data.map((p) => (
                  <tr key={p.id} className="border-b border-stone-100 last:border-0 hover:bg-darah-50/30">
                    <td className="cursor-pointer px-2 py-3.5" onClick={() => navigate(`/pendonor/${p.id}`)}>
                      <p className="font-semibold">{p.nama}</p>
                      <p className="text-sm text-stone-500">{p.kode} · {p.jenisKelamin === 'L' ? 'Laki-laki' : 'Perempuan'}, {p.umur} th</p>
                    </td>
                    <td className="px-2 py-3.5"><GolonganChip kode={p.golongan} /></td>
                    <td className="px-2 py-3.5 text-stone-700">{p.telepon}</td>
                    <td className="px-2 py-3.5">
                      <p>{p.jumlahDonasi}×</p>
                      <p className="text-sm text-stone-500">{p.donasiTerakhir ? `terakhir ${formatTanggal(p.donasiTerakhir)}` : 'belum pernah'}</p>
                    </td>
                    <td className="px-2 py-3.5">
                      {p.layakDonor ? (
                        <span className="rounded-full bg-green-100 px-3 py-1 text-xs font-semibold text-green-800">Boleh donor</span>
                      ) : (
                        <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800">Mulai {formatTanggal(p.bisaDonorLagiPada)}</span>
                      )}
                    </td>
                    <td className="px-2 py-3.5">
                      <div className="flex justify-end gap-1">
                        {p.layakDonor && (
                          <Link to={`/donasi/baru?pendonorId=${p.id}`} className="tombol-hantu px-2.5 text-sm text-darah-700 hover:bg-darah-50">
                            <Icon name="droplet" className="size-4" /> Donor
                          </Link>
                        )}
                        <Link to={`/pendonor/${p.id}`} className="tombol-hantu px-2.5" aria-label="Ubah"><Icon name="pencil" className="size-4" /></Link>
                        <button onClick={() => setAkanDihapus(p)} className="tombol-hantu px-2.5 hover:text-darah-700" aria-label="Hapus"><Icon name="trash" className="size-4" /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {!error && hasil && <Pagination meta={hasil.meta} onChange={(page) => setFilter({ page })} satuan="pendonor" />}
      </section>

      <Modal terbuka={!!akanDihapus} onTutup={() => setAkanDihapus(null)} judul={`Hapus ${akanDihapus?.nama}?`}>
        <p className="text-stone-600">Pendonor yang sudah memiliki riwayat donasi tidak dapat dihapus (aturan backend).</p>
        <div className="mt-6 flex justify-end gap-3">
          <button className="tombol-hantu" onClick={() => setAkanDihapus(null)}>Batal</button>
          <button className="tombol-utama" onClick={hapus}>Ya, hapus</button>
        </div>
      </Modal>
    </div>
  )
}

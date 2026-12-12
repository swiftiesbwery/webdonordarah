import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { api } from '../lib/api.js'
import { formatTanggal, opsiBulan } from '../lib/format.js'
import { STATUS_PERMINTAAN, URUTAN_STATUS } from '../lib/status.js'
import Badge, { GolonganChip, UrgentBadge } from '../components/Badge.jsx'
import Icon from '../components/Icon.jsx'
import Pagination from '../components/Pagination.jsx'
import { ErrorAlert, Kosong, Loading } from '../components/StateViews.jsx'

const URUTAN = [
  { value: 'terbaru', label: 'Terbaru dulu' },
  { value: 'terlama', label: 'Terlama dulu' },
  { value: 'dibutuhkan', label: 'Paling mendesak' },
  { value: 'pemohon', label: 'Nama pemohon (A–Z)' },
]

function Pilihan({ label, value, onChange, children }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-semibold tracking-wider text-stone-500 uppercase">{label}</span>
      <select className="input-dasar py-3" value={value} onChange={(e) => onChange(e.target.value)}>
        {children}
      </select>
    </label>
  )
}

export default function PermintaanList() {
  const navigate = useNavigate()
  // Semua filter disimpan di URL (?q=&status=&page=) agar bisa dibagikan & tombol "kembali" bekerja
  const [params, setParams] = useSearchParams()
  const filter = {
    q: params.get('q') ?? '',
    status: params.get('status') ?? '',
    golonganId: params.get('golonganId') ?? '',
    bulan: params.get('bulan') ?? '',
    sort: params.get('sort') ?? 'terbaru',
    page: Number(params.get('page') ?? 1),
  }

  const [kataKunci, setKataKunci] = useState(filter.q)
  const [golongan, setGolongan] = useState([])
  const [hasil, setHasil] = useState(null)
  const [memuat, setMemuat] = useState(true)
  const [error, setError] = useState(null)
  const [muatUlang, setMuatUlang] = useState(0)

  /** Ubah satu/lebih filter; selain pindah halaman, kembali ke halaman 1 */
  function setFilter(perubahan) {
    const baru = { ...filter, page: 1, ...perubahan }
    const bersih = Object.fromEntries(Object.entries(baru).filter(([k, v]) => v !== '' && !(k === 'page' && v === 1) && !(k === 'sort' && v === 'terbaru')))
    setParams(bersih)
  }

  // Dropdown golongan dari backend
  useEffect(() => {
    api('/golongan').then(setGolongan).catch(() => setGolongan([]))
  }, [])

  // Pencarian ditunda 400 ms setelah berhenti mengetik (debounce)
  useEffect(() => {
    if (kataKunci === filter.q) return
    const t = setTimeout(() => setFilter({ q: kataKunci.trim() }), 400)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kataKunci])

  // Ambil data setiap kali query string berubah
  const queryString = params.toString()
  useEffect(() => {
    let aktif = true
    setMemuat(true)
    api('/permintaan', { params: { ...filter, limit: 8 } })
      .then((data) => {
        if (!aktif) return
        setHasil(data)
        setError(null)
      })
      .catch((e) => aktif && setError(e))
      .finally(() => aktif && setMemuat(false))
    return () => {
      aktif = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [queryString, muatUlang])

  const counts = hasil?.meta.statusCounts
  const adaFilter = filter.q || filter.status || filter.golonganId || filter.bulan

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Permintaan Darah</h1>
          <p className="mt-2 text-stone-600">Cari, saring, dan proses permintaan dari rumah sakit atau keluarga pasien.</p>
        </div>
        <Link to="/permintaan/baru" className="tombol-utama px-6 py-3 text-[17px]">
          <Icon name="plus" className="size-5" /> Permintaan Baru
        </Link>
      </div>

      <section className="kartu space-y-5 p-6">
        <div className="grid gap-4 md:grid-cols-[1.7fr_1fr_1fr_1fr]">
          <label className="block">
            <span className="mb-1.5 block text-xs font-semibold tracking-wider text-stone-500 uppercase">Cari</span>
            <div className="relative">
              <Icon name="search" className="absolute top-1/2 left-4 size-5 -translate-y-1/2 text-stone-400" />
              <input className="input-dasar py-3 pl-12" placeholder="Kode, nama pemohon, atau rumah sakit" value={kataKunci} onChange={(e) => setKataKunci(e.target.value)} />
            </div>
          </label>
          <Pilihan label="Golongan darah" value={filter.golonganId} onChange={(v) => setFilter({ golonganId: v })}>
            <option value="">Semua</option>
            {golongan.map((g) => <option key={g.id} value={g.id}>{g.kode}</option>)}
          </Pilihan>
          <Pilihan label="Tanggal" value={filter.bulan} onChange={(v) => setFilter({ bulan: v })}>
            <option value="">Semua bulan</option>
            {opsiBulan().map((b) => <option key={b.value} value={b.value}>{b.label}</option>)}
          </Pilihan>
          <Pilihan label="Urutkan" value={filter.sort} onChange={(v) => setFilter({ sort: v })}>
            {URUTAN.map((u) => <option key={u.value} value={u.value}>{u.label}</option>)}
          </Pilihan>
        </div>

        {/* Chip status: angka dihitung backend dari SELURUH data yang cocok dengan filter, bukan hanya halaman ini */}
        <div className="flex flex-wrap gap-2.5">
          {['', ...URUTAN_STATUS].map((s) => {
            const aktif = filter.status === s
            const jumlah = counts ? (s ? counts[s] : counts.SEMUA) : '…'
            return (
              <button
                key={s || 'semua'}
                onClick={() => setFilter({ status: s })}
                className={`rounded-full border px-4 py-1.5 text-sm font-semibold transition ${
                  aktif ? 'border-darah-600 bg-darah-600 text-white' : 'border-stone-300 bg-white text-stone-700 hover:border-darah-300'
                }`}
              >
                {s ? STATUS_PERMINTAAN[s].label : 'Semua'} ({jumlah})
              </button>
            )
          })}
        </div>
      </section>

      <section className="kartu overflow-hidden">
        {error ? (
          <ErrorAlert error={error} onRetry={() => setMuatUlang((n) => n + 1)} className="m-6" />
        ) : memuat && !hasil ? (
          <Loading />
        ) : hasil.data.length === 0 ? (
          <Kosong
            judul="Tidak ada permintaan yang cocok"
            teks={adaFilter ? 'Coba ubah kata kunci atau filter.' : 'Permintaan yang masuk akan tampil di sini.'}
            aksi={adaFilter && <button className="tombol-garis" onClick={() => { setKataKunci(''); setParams({}) }}>Hapus semua filter</button>}
          />
        ) : (
          <div className={`overflow-x-auto px-6 pt-2 transition-opacity ${memuat ? 'opacity-50' : ''}`}>
            <table className="w-full min-w-[820px] text-left">
              <thead>
                <tr className="border-b border-stone-200 text-xs font-semibold tracking-wider text-stone-500 uppercase">
                  <th className="px-2 py-4">Kode</th>
                  <th className="px-2 py-4">Pemohon</th>
                  <th className="px-2 py-4">Kebutuhan</th>
                  <th className="px-2 py-4">Tanggal</th>
                  <th className="px-2 py-4">Status</th>
                </tr>
              </thead>
              <tbody>
                {hasil.data.map((p) => (
                  <tr key={p.id} onClick={() => navigate(`/permintaan/${p.id}`)} className={`cursor-pointer border-b border-stone-100 last:border-0 hover:bg-darah-50/40 ${p.urgent ? 'bg-darah-50/60' : ''}`}>
                    <td className="px-2 py-4 font-bold text-darah-700">
                      {p.kode}
                      {p.urgent && <UrgentBadge className="mt-1 flex w-fit" />}
                    </td>
                    <td className="px-2 py-4">
                      <p>{p.namaPemohon}</p>
                      <p className="text-sm text-stone-500">{p.rumahSakit.nama}</p>
                    </td>
                    <td className="px-2 py-4">
                      <div className="flex flex-wrap gap-1.5">
                        {p.kebutuhan.map((k) => <GolonganChip key={k.golonganId} kode={k.golongan} jumlah={k.jumlah} />)}
                      </div>
                    </td>
                    <td className="px-2 py-4 text-stone-700">{formatTanggal(p.createdAt)}</td>
                    <td className="px-2 py-4"><Badge status={p.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {!error && hasil && <Pagination meta={hasil.meta} onChange={(page) => setFilter({ page })} satuan="permintaan" />}
      </section>
    </div>
  )
}

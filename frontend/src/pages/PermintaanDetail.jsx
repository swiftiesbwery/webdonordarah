import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { api } from '../lib/api.js'
import { formatTanggal, formatTanggalJam } from '../lib/format.js'
import { STATUS_PERMINTAAN } from '../lib/status.js'
import { useToast } from '../context/ToastContext.jsx'
import Badge, { UrgentBadge } from '../components/Badge.jsx'
import BloodBag from '../components/BloodBag.jsx'
import Field, { kelasInput } from '../components/Field.jsx'
import Icon from '../components/Icon.jsx'
import Modal from '../components/Modal.jsx'
import StatusStepper from '../components/StatusStepper.jsx'
import { ErrorAlert, Kosong, Loading } from '../components/StateViews.jsx'

const PENJELASAN_AKSI = {
  DIAJUKAN: 'Periksa data pemohon. Verifikasi jika data valid, atau tolak dengan alasan yang jelas.',
  DIVERIFIKASI: 'Saat dipenuhi, kantong dengan kedaluwarsa terdekat dialokasikan dan stok berkurang dalam satu transaksi.',
  DIPENUHI: 'Tandai selesai setelah kantong diserahkan ke rumah sakit. Kantong akan berstatus terpakai.',
  SELESAI: 'Permintaan sudah selesai. Tidak ada tindakan lagi.',
  DITOLAK: 'Permintaan sudah ditolak. Tidak ada tindakan lagi.',
}

function InfoItem({ icon, label, children }) {
  return (
    <div className="flex items-start gap-3">
      <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-darah-50 text-darah-600">
        <Icon name={icon} className="size-5" />
      </span>
      <div className="min-w-0">
        <p className="text-sm text-stone-500">{label}</p>
        <p className="font-bold break-words">{children}</p>
      </div>
    </div>
  )
}

function KartuKebutuhan({ k, tampilkanStok }) {
  const cukup = !tampilkanStok || k.cukup
  return (
    <div className={`flex items-center gap-5 rounded-2xl border p-5 ${cukup ? 'border-green-200 bg-green-50/50' : 'border-darah-200 bg-darah-50/60'}`}>
      <BloodBag kode={k.golongan} stok={tampilkanStok ? k.stokTersedia : 30} status={!tampilkanStok || k.stokTersedia >= 10 ? 'AMAN' : 'MENIPIS'} className="w-16 shrink-0" />
      <div>
        <p className="text-sm text-stone-600">Diminta</p>
        <p>
          <span className="text-3xl font-bold">{k.jumlah}</span> <span className="text-stone-700">kantong</span>
        </p>
        {tampilkanStok && (
          <>
            <p className="mt-1 text-sm text-stone-600">
              Stok tersedia: <b className="text-tinta">{k.stokTersedia}</b>
            </p>
            <span className={`mt-2 inline-block rounded-full px-3 py-1 text-xs font-bold ${k.cukup ? 'bg-green-100 text-green-800' : 'bg-darah-100 text-darah-700'}`}>
              {k.cukup ? 'Cukup' : `Kurang ${k.kekurangan} kantong`}
            </span>
          </>
        )}
      </div>
    </div>
  )
}

export default function PermintaanDetail() {
  const { id } = useParams() // parameter dari URL /permintaan/:id
  const navigate = useNavigate()
  const toast = useToast()

  const [data, setData] = useState(null)
  const [memuat, setMemuat] = useState(true)
  const [errorMuat, setErrorMuat] = useState(null)
  const [errorAksi, setErrorAksi] = useState(null) // pesan dari API saat aksi gagal (409/422)
  const [prosesAksi, setProsesAksi] = useState('')
  const [modal, setModal] = useState('') // '' | 'tolak' | 'hapus'
  const [alasan, setAlasan] = useState('')
  const [errorAlasan, setErrorAlasan] = useState('')

  async function muat() {
    try {
      setData(await api(`/permintaan/${id}`))
      setErrorMuat(null)
    } catch (e) {
      setErrorMuat(e)
    } finally {
      setMemuat(false)
    }
  }

  useEffect(() => {
    setMemuat(true)
    setErrorAksi(null)
    muat()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id])

  /** Jalankan aksi status: verifikasi | penuhi | tolak | selesaikan */
  async function jalankan(aksi, body) {
    setProsesAksi(aksi)
    setErrorAksi(null)
    try {
      const hasil = await api(`/permintaan/${id}/${aksi}`, { method: 'POST', body })
      setData(hasil.data)
      toast(hasil.message)
      setModal('')
      return true
    } catch (e) {
      if (aksi === 'tolak' && e.errors?.alasan) {
        setErrorAlasan(e.errors.alasan)
        return false
      }
      setErrorAksi(e)
      setModal('')
      await muat() // tampilkan kondisi terbaru dari database (status & stok tidak berubah)
      return false
    } finally {
      setProsesAksi('')
    }
  }

  async function hapus() {
    setProsesAksi('hapus')
    try {
      const hasil = await api(`/permintaan/${id}`, { method: 'DELETE' })
      toast(hasil.message)
      navigate('/permintaan')
    } catch (e) {
      setErrorAksi(e)
      setModal('')
      await muat()
    } finally {
      setProsesAksi('')
    }
  }

  if (memuat) return <Loading teks="Memuat detail permintaan..." className="py-40" />
  if (errorMuat)
    return (
      <div className="space-y-4">
        <Link to="/permintaan" className="font-semibold text-darah-700">‹ Kembali ke daftar</Link>
        <ErrorAlert error={errorMuat} judul={errorMuat.status === 404 ? 'Permintaan tidak ditemukan' : undefined} onRetry={muat} />
      </div>
    )

  const boleh = (aksi) => data.aksiTersedia.includes(aksi)
  const tampilkanStok = ['DIAJUKAN', 'DIVERIFIKASI'].includes(data.status)
  const ditolakDari = data.riwayat.find((r) => r.keStatus === 'DITOLAK')?.dariStatus
  const kekurangan = data.kebutuhan.filter((k) => !k.cukup)

  return (
    <div className="space-y-6">
      <div>
        <button onClick={() => navigate(-1)} className="font-semibold text-darah-700 hover:underline">‹ Kembali ke daftar</button>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-4">
            <h1 className="text-3xl font-bold tracking-tight">{data.kode}</h1>
            <Badge status={data.status} className="px-4 py-1.5 text-sm" />
            {data.urgent && <UrgentBadge className="px-4 py-1.5 text-sm" />}
          </div>
          <p className="text-stone-600">Diajukan {formatTanggalJam(data.createdAt)}</p>
        </div>
      </div>

      <StatusStepper status={data.status} ditolakDari={ditolakDari} />

      <div className="grid gap-6 xl:grid-cols-[1.6fr_1fr]">
        {/* Kolom kiri */}
        <div className="space-y-6">
          <section className="kartu p-6">
            <h2 className="mb-5 text-xl font-bold">Data pemohon</h2>
            <div className="grid gap-5 sm:grid-cols-2">
              <InfoItem icon="users" label="Pemohon">{data.namaPemohon}</InfoItem>
              <InfoItem icon="heart" label="Rumah sakit tujuan">{data.rumahSakit.nama}</InfoItem>
              <InfoItem icon="phone" label="Kontak">{data.kontak}</InfoItem>
              <InfoItem icon="calendar" label="Dibutuhkan sebelum">{formatTanggal(data.dibutuhkanSebelum)}</InfoItem>
            </div>
            {data.catatan && <p className="mt-5 rounded-xl bg-stone-50 p-4 text-stone-700"><b>Catatan:</b> {data.catatan}</p>}
          </section>

          <section className="kartu p-6">
            <h2 className="mb-5 text-xl font-bold">{tampilkanStok ? 'Rincian kebutuhan vs stok' : 'Rincian kebutuhan'}</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              {data.kebutuhan.map((k) => <KartuKebutuhan key={k.golonganId} k={k} tampilkanStok={tampilkanStok} />)}
            </div>
          </section>

          <section className="kartu p-6">
            <h2 className="mb-5 text-xl font-bold">Riwayat status</h2>
            <ol className="relative space-y-6 border-l-2 border-darah-100 pl-6">
              {data.riwayat.map((r) => (
                <li key={r.id} className="relative">
                  <span
                    className="absolute top-1 -left-[33px] size-4 rounded-full border-[3px] border-white shadow"
                    style={{ background: STATUS_PERMINTAAN[r.keStatus].warna }}
                  />
                  <p className="font-semibold">
                    {r.keStatusLabel}
                    {r.petugas ? ` oleh ${r.petugas}` : r.dariStatus === null ? ` oleh ${data.namaPemohon}` : ''}
                  </p>
                  {r.keterangan && <p className="text-sm text-stone-600">{r.keterangan}</p>}
                  <p className="text-sm text-stone-500">{formatTanggalJam(r.createdAt)}</p>
                </li>
              ))}
            </ol>
          </section>
        </div>

        {/* Kolom kanan */}
        <div className="space-y-6">
          {errorAksi && <ErrorAlert error={errorAksi} judul={errorAksi.status === 422 ? 'Permintaan belum bisa dipenuhi' : 'Tindakan ditolak'} />}

          {!errorAksi && data.status === 'DIVERIFIKASI' && !data.stokCukup && (
            <ErrorAlert
              judul="Stok belum mencukupi"
              error={`${kekurangan.map((k) => `${k.golongan} kurang ${k.kekurangan} kantong`).join(', ')}. Permintaan dapat dipenuhi setelah stok bertambah, atau ditolak.`}
            />
          )}

          {data.status === 'DITOLAK' && data.alasanTolak && (
            <div className="rounded-2xl border border-darah-200 bg-darah-50 p-5">
              <p className="font-bold text-darah-800">Alasan penolakan</p>
              <p className="mt-1 text-darah-900">{data.alasanTolak}</p>
            </div>
          )}

          <section className="kartu p-6">
            <h2 className="text-xl font-bold">Tindakan</h2>
            <p className="mt-2 mb-5 leading-relaxed text-stone-600">{PENJELASAN_AKSI[data.status]}</p>
            <div className="space-y-3">
              {boleh('verifikasi') && (
                <button className="tombol-utama w-full py-3.5 text-[17px]" disabled={!!prosesAksi} onClick={() => jalankan('verifikasi')}>
                  <Icon name="check" className="size-5" /> {prosesAksi === 'verifikasi' ? 'Memproses...' : 'Verifikasi Permintaan'}
                </button>
              )}
              {boleh('penuhi') && (
                <button className="tombol-utama w-full py-3.5 text-[17px]" disabled={!!prosesAksi} onClick={() => jalankan('penuhi')}>
                  <Icon name="droplet" className="size-5" /> {prosesAksi === 'penuhi' ? 'Mengalokasikan...' : 'Penuhi Permintaan'}
                </button>
              )}
              {boleh('selesaikan') && (
                <button className="tombol-utama w-full py-3.5 text-[17px]" disabled={!!prosesAksi} onClick={() => jalankan('selesaikan')}>
                  <Icon name="check" className="size-5" /> {prosesAksi === 'selesaikan' ? 'Memproses...' : 'Tandai Selesai (Diserahkan)'}
                </button>
              )}
              {boleh('tolak') && (
                <button className="tombol-garis w-full py-3.5 text-[17px]" disabled={!!prosesAksi} onClick={() => { setAlasan(''); setErrorAlasan(''); setModal('tolak') }}>
                  Tolak Permintaan
                </button>
              )}
              {(boleh('ubah') || boleh('hapus')) && (
                <div className="flex gap-3 pt-1">
                  {boleh('ubah') && (
                    <Link to={`/permintaan/${data.id}/ubah`} className="tombol-hantu flex-1 border border-stone-200">
                      <Icon name="pencil" className="size-4" /> Ubah
                    </Link>
                  )}
                  {boleh('hapus') && (
                    <button className="tombol-hantu flex-1 border border-stone-200 hover:text-darah-700" onClick={() => setModal('hapus')}>
                      <Icon name="trash" className="size-4" /> Hapus
                    </button>
                  )}
                </div>
              )}
            </div>
          </section>

          <section className="kartu p-6">
            {data.alokasi.length === 0 ? (
              <div className="py-4 text-center">
                <svg viewBox="0 0 60 80" className="mx-auto w-14" aria-hidden="true">
                  <path d="M30 2 C30 2 58 38 58 54 A28 28 0 0 1 2 54 C2 38 30 2 30 2Z" fill="#e8b9c0" />
                  <path d="M16 54 Q16 66 26 71" fill="none" stroke="rgba(255,255,255,.7)" strokeWidth="4" strokeLinecap="round" />
                </svg>
                <p className="mt-4 font-bold">Belum ada kantong dialokasikan</p>
                <p className="mt-1 text-sm text-stone-500">Kantong akan muncul di sini setelah permintaan dipenuhi.</p>
              </div>
            ) : (
              <>
                <h2 className="mb-4 text-lg font-bold">Kantong dialokasikan ({data.alokasi.length})</h2>
                <ul className="space-y-2">
                  {data.alokasi.map((a) => (
                    <li key={a.kantongId} className="flex items-center gap-3 rounded-xl bg-darah-50/60 px-4 py-3">
                      <span className="rounded-lg bg-darah-100 px-2 py-1 text-sm font-bold text-darah-700">{a.golongan}</span>
                      <div className="flex-1">
                        <p className="font-semibold">{a.kode}</p>
                        <p className="text-xs text-stone-500">{a.volumeMl} ml · kedaluwarsa {formatTanggal(a.tanggalKedaluwarsa)}</p>
                      </div>
                      <Badge jenis="kantong" status={a.statusKantong} />
                    </li>
                  ))}
                </ul>
              </>
            )}
          </section>
        </div>
      </div>

      <Modal terbuka={modal === 'tolak'} onTutup={() => setModal('')} judul={`Tolak ${data.kode}?`}>
        <form
          noValidate
          onSubmit={(e) => {
            e.preventDefault()
            jalankan('tolak', { alasan })
          }}
          className="space-y-4"
        >
          <Field label="Alasan penolakan" error={errorAlasan}>
            <textarea rows={3} className={kelasInput(errorAlasan)} value={alasan} onChange={(e) => setAlasan(e.target.value)} placeholder="Misal: data pasien tidak lengkap" autoFocus />
          </Field>
          <div className="flex justify-end gap-3">
            <button type="button" className="tombol-hantu" onClick={() => setModal('')}>Batal</button>
            <button className="tombol-utama" disabled={!!prosesAksi}>{prosesAksi === 'tolak' ? 'Menyimpan...' : 'Tolak Permintaan'}</button>
          </div>
        </form>
      </Modal>

      <Modal terbuka={modal === 'hapus'} onTutup={() => setModal('')} judul={`Hapus ${data.kode}?`}>
        <p className="text-stone-600">Permintaan beserta rinciannya akan dihapus permanen. Hanya permintaan berstatus Diajukan yang dapat dihapus.</p>
        <div className="mt-6 flex justify-end gap-3">
          <button className="tombol-hantu" onClick={() => setModal('')}>Batal</button>
          <button className="tombol-utama" disabled={!!prosesAksi} onClick={hapus}>{prosesAksi === 'hapus' ? 'Menghapus...' : 'Ya, hapus'}</button>
        </div>
      </Modal>
    </div>
  )
}

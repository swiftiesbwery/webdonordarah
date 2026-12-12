import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { api } from '../lib/api.js'
import { keInputTanggal } from '../lib/format.js'
import { useToast } from '../context/ToastContext.jsx'
import PermintaanForm from '../components/PermintaanForm.jsx'
import { ErrorAlert, Loading } from '../components/StateViews.jsx'

/** /permintaan/baru (tambah) dan /permintaan/:id/ubah (edit, hanya saat Diajukan) */
export default function PermintaanFormPage() {
  const { id } = useParams()
  const modeUbah = Boolean(id)
  const navigate = useNavigate()
  const toast = useToast()
  const [nilaiAwal, setNilaiAwal] = useState(null)
  const [memuat, setMemuat] = useState(modeUbah)
  const [error, setError] = useState(null)

  useEffect(() => {
    if (!modeUbah) return
    api(`/permintaan/${id}`)
      .then((p) => {
        if (!p.aksiTersedia.includes('ubah')) {
          setError(new Error(`Permintaan ${p.kode} berstatus ${p.statusLabel} sehingga tidak dapat diubah lagi.`))
          return
        }
        setNilaiAwal({
          namaPemohon: p.namaPemohon,
          kontak: p.kontak,
          rumahSakitId: String(p.rumahSakit.id),
          dibutuhkanSebelum: keInputTanggal(p.dibutuhkanSebelum),
          catatan: p.catatan ?? '',
          urgent: Boolean(p.urgent),
          detail: p.kebutuhan.map((k) => ({ golonganId: String(k.golonganId), jumlah: k.jumlah })),
        })
      })
      .catch(setError)
      .finally(() => setMemuat(false))
  }, [id, modeUbah])

  async function simpan(payload) {
    const hasil = modeUbah
      ? await api(`/permintaan/${id}`, { method: 'PUT', body: payload })
      : await api('/permintaan', { method: 'POST', body: payload })
    toast(hasil.message)
    navigate(`/permintaan/${hasil.data.id}`)
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <Link to={modeUbah ? `/permintaan/${id}` : '/permintaan'} className="font-semibold text-darah-700 hover:underline">‹ Kembali</Link>
        <h1 className="mt-3 text-3xl font-bold tracking-tight">{modeUbah ? 'Ubah permintaan' : 'Permintaan baru'}</h1>
        <p className="mt-2 text-stone-600">
          {modeUbah ? 'Perubahan hanya bisa dilakukan selama permintaan belum diverifikasi.' : 'Catat permintaan dari rumah sakit atau keluarga pasien.'}
        </p>
      </div>
      {memuat ? (
        <Loading />
      ) : error ? (
        <ErrorAlert error={error} />
      ) : (
        <PermintaanForm
          nilaiAwal={nilaiAwal ?? undefined}
          onSubmit={simpan}
          labelSubmit={modeUbah ? 'Simpan Perubahan' : 'Simpan Permintaan'}
          onBatal={() => navigate(-1)}
        />
      )}
    </div>
  )
}

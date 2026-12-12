import { STATUS_KANTONG, STATUS_PERMINTAAN, STATUS_STOK } from '../lib/status.js'

const KAMUS = { permintaan: STATUS_PERMINTAAN, kantong: STATUS_KANTONG, stok: STATUS_STOK }

/** <Badge jenis="permintaan" status="DIAJUKAN" /> */
export default function Badge({ status, jenis = 'permintaan', className = '' }) {
  const info = KAMUS[jenis][status] ?? { label: status, badge: 'bg-stone-100 text-stone-700' }
  return (
    <span className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold whitespace-nowrap ${info.badge} ${className}`}>
      {info.label}
    </span>
  )
}

/** Chip kebutuhan darah: "A+ ×2" */
export function GolonganChip({ kode, jumlah }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-lg bg-darah-100 px-2.5 py-1 text-[13px] font-bold whitespace-nowrap text-darah-700">
      {kode}
      {jumlah !== undefined && <span className="font-semibold">×{jumlah}</span>}
    </span>
  )
}

/** Penanda permintaan urgent (didahulukan di antrian petugas) */
export function UrgentBadge({ className = '' }) {
  return (
    <span className={`inline-flex items-center gap-1 rounded-full bg-darah-700 px-2.5 py-0.5 text-xs font-bold whitespace-nowrap text-white ${className}`}>
      <span aria-hidden="true">!</span> Urgent
    </span>
  )
}

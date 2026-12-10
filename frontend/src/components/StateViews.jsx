// Tampilan standar untuk status memuat, data kosong, dan error.
import Icon from './Icon.jsx'

export function Loading({ teks = 'Memuat data...', className = 'py-16' }) {
  return (
    <div className={`flex flex-col items-center justify-center gap-3 text-stone-500 ${className}`} role="status">
      <span className="size-8 animate-spin rounded-full border-[3px] border-darah-100 border-t-darah-600" />
      <span className="text-sm">{teks}</span>
    </div>
  )
}

export function Kosong({ judul = 'Belum ada data', teks, aksi, className = 'py-14' }) {
  return (
    <div className={`flex flex-col items-center justify-center gap-2 px-6 text-center ${className}`}>
      <span className="mb-1 grid size-14 place-items-center rounded-2xl bg-darah-50 text-darah-400">
        <Icon name="inbox" className="size-7" />
      </span>
      <p className="font-semibold text-stone-800">{judul}</p>
      {teks && <p className="max-w-sm text-sm text-stone-500">{teks}</p>}
      {aksi && <div className="mt-2">{aksi}</div>}
    </div>
  )
}

export function ErrorAlert({ error, onRetry, judul, className = '' }) {
  if (!error) return null
  const pesan = typeof error === 'string' ? error : error.message
  return (
    <div className={`flex items-start gap-3 rounded-2xl border border-darah-200 bg-darah-50 p-4 text-sm text-darah-900 ${className}`} role="alert">
      <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-darah-100 text-darah-700">
        <Icon name="alert" className="size-5" />
      </span>
      <div className="flex-1">
        {judul && <p className="font-bold text-darah-800">{judul}</p>}
        <p className="leading-relaxed">{pesan}</p>
      </div>
      {onRetry && (
        <button onClick={onRetry} className="tombol-hantu shrink-0 text-darah-700 hover:bg-darah-100">
          <Icon name="refresh" className="size-4" /> Coba lagi
        </button>
      )}
    </div>
  )
}

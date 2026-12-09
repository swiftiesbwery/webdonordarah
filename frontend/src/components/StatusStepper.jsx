import Icon from './Icon.jsx'
import { STATUS_PERMINTAAN } from '../lib/status.js'

const ALUR = ['DIAJUKAN', 'DIVERIFIKASI', 'DIPENUHI', 'SELESAI']

/**
 * Langkah status di halaman detail.
 * Jika DITOLAK, langkah berhenti di status asal penolakan lalu ditambah langkah "Ditolak".
 */
export default function StatusStepper({ status, ditolakDari }) {
  let langkah = ALUR
  let indeksAktif = ALUR.indexOf(status)
  if (status === 'DITOLAK') {
    const asal = ALUR.indexOf(ditolakDari ?? 'DIAJUKAN')
    langkah = [...ALUR.slice(0, asal + 1), 'DITOLAK']
    indeksAktif = langkah.length - 1
  }

  return (
    <ol className="kartu flex items-center gap-2 overflow-x-auto px-6 py-5 sm:px-8">
      {langkah.map((s, i) => {
        const lewat = i < indeksAktif || (status === 'SELESAI' && i === indeksAktif)
        const aktif = i === indeksAktif && !lewat
        const tolak = s === 'DITOLAK'
        return (
          <li key={s} className={`flex items-center gap-3 ${i < langkah.length - 1 ? 'flex-1' : ''}`}>
            <span
              className={`grid size-10 shrink-0 place-items-center rounded-full text-[15px] font-bold ${
                tolak
                  ? 'bg-darah-600 text-white'
                  : lewat
                    ? 'bg-green-700 text-white'
                    : aktif
                      ? 'bg-darah-600 text-white shadow-[0_0_0_4px_rgba(184,31,51,0.12)]'
                      : 'border-2 border-stone-300 text-stone-500'
              }`}
            >
              {tolak ? <Icon name="x" className="size-5" strokeWidth={2.6} /> : lewat ? <Icon name="check" className="size-5" strokeWidth={2.6} /> : i + 1}
            </span>
            <span className={`whitespace-nowrap ${aktif || tolak ? 'font-bold text-tinta' : 'text-stone-500'}`}>
              {STATUS_PERMINTAAN[s].label}
            </span>
            {i < langkah.length - 1 && (
              <span className={`h-0.5 min-w-8 flex-1 rounded ${lewat ? 'bg-green-700' : 'bg-darah-100'}`} />
            )}
          </li>
        )
      })}
    </ol>
  )
}

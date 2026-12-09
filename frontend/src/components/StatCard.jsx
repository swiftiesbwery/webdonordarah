import Icon from './Icon.jsx'

const WARNA = {
  merah: 'bg-darah-100 text-darah-600',
  biru: 'bg-blue-100 text-blue-700',
  kuning: 'bg-amber-100 text-amber-700',
  hijau: 'bg-green-100 text-green-700',
}

export default function StatCard({ icon, warna = 'merah', judul, nilai, keterangan }) {
  return (
    <div className="kartu flex items-center gap-4 p-5">
      <span className={`grid size-14 shrink-0 place-items-center rounded-2xl ${WARNA[warna]}`}>
        <Icon name={icon} className="size-6" />
      </span>
      <div className="min-w-0">
        <p className="text-sm font-medium text-stone-600">{judul}</p>
        <p className="text-4xl leading-tight font-extrabold tracking-tight">{nilai}</p>
        <p className="text-[13px] text-stone-500">{keterangan}</p>
      </div>
    </div>
  )
}

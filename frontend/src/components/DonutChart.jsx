// Diagram donat sederhana dengan SVG (tanpa library chart)
export default function DonutChart({ items, total, label = 'permintaan' }) {
  const r = 52
  const keliling = 2 * Math.PI * r
  const celah = total > 0 && items.filter((i) => i.jumlah > 0).length > 1 ? 3 : 0
  let offset = 0

  return (
    <div className="relative size-44 shrink-0">
      <svg viewBox="0 0 140 140" className="size-full -rotate-90">
        <circle cx="70" cy="70" r={r} fill="none" stroke="#f3eded" strokeWidth="20" />
        {total > 0 &&
          items.map((item) => {
            const panjang = (item.jumlah / total) * keliling
            const segmen = (
              <circle
                key={item.status}
                cx="70"
                cy="70"
                r={r}
                fill="none"
                stroke={item.warna}
                strokeWidth="20"
                strokeDasharray={`${Math.max(0, panjang - celah)} ${keliling}`}
                strokeDashoffset={-offset}
              >
                <title>{`${item.label}: ${item.jumlah}`}</title>
              </circle>
            )
            offset += panjang
            return item.jumlah > 0 ? segmen : null
          })}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-4xl font-extrabold tracking-tight">{total}</span>
        <span className="text-sm text-stone-500">{label}</span>
      </div>
    </div>
  )
}

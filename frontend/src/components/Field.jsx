// Pembungkus label + input + pesan error dari API
export default function Field({ label, error, hint, children, className = '' }) {
  return (
    <label className={`block ${className}`}>
      {label && <span className="mb-1.5 block text-sm font-semibold text-stone-700">{label}</span>}
      {children}
      {error ? (
        <span className="mt-1.5 block text-[13px] font-medium text-darah-700">{error}</span>
      ) : (
        hint && <span className="mt-1.5 block text-[13px] text-stone-500">{hint}</span>
      )}
    </label>
  )
}

/** Kelas input; merah bila ada error */
export const kelasInput = (error) => `input-dasar ${error ? 'border-darah-400 bg-darah-50/40 focus:ring-darah-100' : ''}`

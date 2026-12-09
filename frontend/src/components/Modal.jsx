import { useEffect } from 'react'

export default function Modal({ terbuka, onTutup, judul, children }) {
  useEffect(() => {
    if (!terbuka) return
    const tekan = (e) => e.key === 'Escape' && onTutup()
    window.addEventListener('keydown', tekan)
    return () => window.removeEventListener('keydown', tekan)
  }, [terbuka, onTutup])

  if (!terbuka) return null
  return (
    <div className="fixed inset-0 z-40 grid place-items-center bg-stone-900/40 p-4 backdrop-blur-[2px]" onClick={onTutup}>
      <div className="kartu w-full max-w-md p-6" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
        <h2 className="mb-3 text-lg font-bold">{judul}</h2>
        {children}
      </div>
    </div>
  )
}

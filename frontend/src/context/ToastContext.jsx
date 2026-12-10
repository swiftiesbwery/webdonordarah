import { createContext, useCallback, useContext, useState } from 'react'
import Icon from '../components/Icon.jsx'

const ToastContext = createContext(null)

/** Notifikasi kecil di pojok kanan bawah, hilang sendiri setelah 4 detik */
export function ToastProvider({ children }) {
  const [daftar, setDaftar] = useState([])

  const tampilkan = useCallback((pesan, jenis = 'sukses') => {
    const id = Date.now() + Math.random()
    setDaftar((lama) => [...lama, { id, pesan, jenis }])
    setTimeout(() => setDaftar((lama) => lama.filter((t) => t.id !== id)), 4000)
  }, [])

  return (
    <ToastContext.Provider value={tampilkan}>
      {children}
      <div className="fixed right-5 bottom-5 z-50 flex w-[min(380px,calc(100vw-2.5rem))] flex-col gap-2">
        {daftar.map((t) => (
          <div
            key={t.id}
            role="status"
            className={`flex items-start gap-3 rounded-xl px-4 py-3 text-sm font-medium shadow-lg ${
              t.jenis === 'sukses' ? 'bg-stone-900 text-white' : 'bg-darah-700 text-white'
            }`}
          >
            <Icon name={t.jenis === 'sukses' ? 'check' : 'alert'} className="mt-0.5 size-4 shrink-0" />
            <span>{t.pesan}</span>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export const useToast = () => useContext(ToastContext)

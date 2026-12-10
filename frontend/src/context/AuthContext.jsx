import { createContext, useContext, useEffect, useState } from 'react'
import { api, TOKEN_KEY } from '../lib/api.js'

const AuthContext = createContext(null)
const PETUGAS_KEY = 'darahkita_petugas'

export function AuthProvider({ children }) {
  const [petugas, setPetugas] = useState(() => {
    const tersimpan = localStorage.getItem(PETUGAS_KEY)
    return tersimpan && localStorage.getItem(TOKEN_KEY) ? JSON.parse(tersimpan) : null
  })

  async function login(email, password) {
    const hasil = await api('/auth/login', { method: 'POST', body: { email, password } })
    localStorage.setItem(TOKEN_KEY, hasil.token)
    localStorage.setItem(PETUGAS_KEY, JSON.stringify(hasil.petugas))
    setPetugas(hasil.petugas)
  }

  function logout() {
    localStorage.removeItem(TOKEN_KEY)
    localStorage.removeItem(PETUGAS_KEY)
    setPetugas(null)
  }

  // api.js mengirim event ini jika server membalas 401 (token kedaluwarsa)
  useEffect(() => {
    window.addEventListener('sesi-berakhir', logout)
    return () => window.removeEventListener('sesi-berakhir', logout)
  }, [])

  return <AuthContext.Provider value={{ petugas, login, logout }}>{children}</AuthContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => useContext(AuthContext)

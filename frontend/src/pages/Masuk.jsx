import { useState } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router'
import { useAuth } from '../context/AuthContext.jsx'
import Field, { kelasInput } from '../components/Field.jsx'
import Logo from '../components/Logo.jsx'
import { ErrorAlert } from '../components/StateViews.jsx'
import { HeroLatar, IlustrasiDarah } from '../components/Hero.jsx'

export default function Masuk() {
  const { petugas, login } = useAuth()
  const navigate = useNavigate()
  const lokasi = useLocation()
  const [form, setForm] = useState({ email: '', password: '' })
  const [errors, setErrors] = useState({})
  const [pesan, setPesan] = useState('')
  const [memuat, setMemuat] = useState(false)

  if (petugas) return <Navigate to="/dashboard" replace />

  async function kirim(e) {
    e.preventDefault()
    setMemuat(true)
    setErrors({})
    setPesan('')
    try {
      await login(form.email, form.password)
      navigate(lokasi.state?.dari ?? '/dashboard', { replace: true })
    } catch (err) {
      setErrors(err.errors)
      setPesan(err.message)
    } finally {
      setMemuat(false)
    }
  }

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="flex flex-col px-6 py-8 sm:px-12">
        <Logo />
        <div className="mx-auto my-auto w-full max-w-sm py-12">
          <h1 className="text-3xl font-extrabold tracking-tight">Masuk petugas</h1>
          <p className="mt-2 text-stone-600">Kelola permintaan, stok kantong, dan donasi.</p>
          <form onSubmit={kirim} noValidate className="mt-8 space-y-5">
            {pesan && <ErrorAlert error={pesan} />}
            <Field label="Email" error={errors.email}>
              <input className={kelasInput(errors.email)} type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} autoComplete="username" />
            </Field>
            <Field label="Password" error={errors.password}>
              <input className={kelasInput(errors.password)} type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} autoComplete="current-password" />
            </Field>
            <button className="tombol-utama w-full py-3" disabled={memuat}>
              {memuat ? 'Memeriksa...' : 'Masuk'}
            </button>
            <p className="rounded-xl bg-stone-100 p-3 text-center text-sm text-stone-600">
              Akun demo: <b>dewi@darahkita.test</b> / <b>password123</b>
            </p>
          </form>
        </div>
      </div>
      <div className="hidden p-6 lg:block">
        <HeroLatar className="h-full">
          <div className="flex h-full min-h-[calc(100vh-3rem)] flex-col justify-center p-14">
            <IlustrasiDarah className="w-full max-w-md" label="A+" />
            <p className="mt-10 max-w-md text-4xl leading-tight font-extrabold">Setiap kantong tercatat, setiap permintaan terpantau.</p>
          </div>
        </HeroLatar>
      </div>
    </div>
  )
}

import { Route, Routes } from 'react-router'
import PublicLayout from './layouts/PublicLayout.jsx'
import AdminLayout from './layouts/AdminLayout.jsx'
import Beranda from './pages/Beranda.jsx'
import Masuk from './pages/Masuk.jsx'
import AjukanPublik from './pages/AjukanPublik.jsx'
import Dashboard from './pages/Dashboard.jsx'
import PermintaanList from './pages/PermintaanList.jsx'
import PermintaanDetail from './pages/PermintaanDetail.jsx'
import PermintaanFormPage from './pages/PermintaanFormPage.jsx'
import StokKantong from './pages/StokKantong.jsx'
import PendonorList from './pages/PendonorList.jsx'
import PendonorFormPage from './pages/PendonorFormPage.jsx'
import CatatDonasi from './pages/CatatDonasi.jsx'
import SyaratDonor from './pages/SyaratDonor.jsx'
import NotFound from './pages/NotFound.jsx'

export default function App() {
  return (
    <Routes>
      {/* Halaman publik */}
      <Route element={<PublicLayout />}>
        <Route path="/" element={<Beranda />} />
        <Route path="/ajukan" element={<AjukanPublik />} />
      </Route>
      <Route path="/syarat-donor" element={<SyaratDonor />} />
      <Route path="/masuk" element={<Masuk />} />

      {/* Halaman petugas (wajib login) */}
      <Route element={<AdminLayout />}>
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/permintaan" element={<PermintaanList />} />
        <Route path="/permintaan/baru" element={<PermintaanFormPage />} />
        <Route path="/permintaan/:id" element={<PermintaanDetail />} />
        <Route path="/permintaan/:id/ubah" element={<PermintaanFormPage />} />
        <Route path="/stok" element={<StokKantong />} />
        <Route path="/pendonor" element={<PendonorList />} />
        <Route path="/pendonor/baru" element={<PendonorFormPage />} />
        <Route path="/pendonor/:id" element={<PendonorFormPage />} />
        <Route path="/donasi/baru" element={<CatatDonasi />} />
      </Route>

      <Route path="*" element={<NotFound />} />
    </Routes>
  )
}

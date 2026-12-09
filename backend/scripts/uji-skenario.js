// =====================================================================
// Uji skenario otomatis lewat API (bukti pengujian backend).
// Prasyarat: database baru di-seed (`npm run db:seed`) dan server berjalan (`npm run dev`).
// Jalankan: npm run test:api
// =====================================================================
const API = process.env.API_URL || 'http://localhost:3000/api'
let token = ''
let lulus = 0
let gagal = 0

async function panggil(method, path, body) {
  const res = await fetch(API + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  })
  const data = await res.json().catch(() => ({}))
  return { status: res.status, data }
}

function cek(kondisi, pesan, info = '') {
  if (kondisi) {
    lulus++
    console.log(`  ✔ ${pesan}`)
  } else {
    gagal++
    console.log(`  ✘ ${pesan} ${info}`)
  }
}

async function stok() {
  const { data } = await panggil('GET', '/golongan')
  return Object.fromEntries(data.map((g) => [g.kode, g.stok]))
}

const judul = (t) => console.log(`\n▶ ${t}`)

async function main() {
  judul('Login petugas')
  const login = await panggil('POST', '/auth/login', { email: 'dewi@darahkita.test', password: 'password123' })
  cek(login.status === 200, 'login berhasil')
  token = login.data.token

  // ---------------------------------------------------------------
  judul('SKENARIO 1 (positive) — PRM-0055 A+ x2, O- x1: verifikasi lalu penuhi')
  const awal = await stok()
  console.log(`  stok awal  A+=${awal['A+']}  O-=${awal['O-']}`)
  const v = await panggil('POST', '/permintaan/55/verifikasi')
  cek(v.status === 200 && v.data.data.status === 'DIVERIFIKASI', 'status Diajukan -> Diverifikasi')
  const p = await panggil('POST', '/permintaan/55/penuhi')
  cek(p.status === 200 && p.data.data.status === 'DIPENUHI', 'status Diverifikasi -> Dipenuhi', JSON.stringify(p.data))
  cek(p.data.data?.alokasi?.length === 3, '3 kantong tercatat di AlokasiKantong')
  const setelah = await stok()
  console.log(`  stok akhir A+=${setelah['A+']}  O-=${setelah['O-']}`)
  cek(setelah['A+'] === awal['A+'] - 2 && setelah['O-'] === awal['O-'] - 1, 'stok A+ berkurang 2 dan O- berkurang 1')
  const riwayat = p.data.data?.riwayat?.map((r) => r.keStatus).join(' <- ')
  cek(p.data.data?.riwayat?.length === 3, `log status tersimpan (${riwayat})`)

  // ---------------------------------------------------------------
  judul('SKENARIO 2 (negative) — PRM-0054 A+ x2, O- x6 saat stok O- tidak cukup')
  const sebelum2 = await stok()
  console.log(`  stok sebelum A+=${sebelum2['A+']}  O-=${sebelum2['O-']}`)
  const n = await panggil('POST', '/permintaan/54/penuhi')
  cek(n.status === 422, `ditolak dengan HTTP 422 — "${n.data.message}"`)
  const d54 = await panggil('GET', '/permintaan/54')
  cek(d54.data.status === 'DIVERIFIKASI', 'status tetap Diverifikasi (rollback)')
  cek(d54.data.alokasi.length === 0, 'tidak ada kantong yang dialokasikan')
  const sesudah2 = await stok()
  cek(sesudah2['A+'] === sebelum2['A+'], `stok A+ tetap ${sesudah2['A+']} walau A+ sempat dialokasikan di dalam transaksi`)

  // ---------------------------------------------------------------
  judul('SKENARIO 3 (negative) — permintaan berulang & perpindahan status ilegal')
  const sebelum3 = await stok()
  const ulang = await panggil('POST', '/permintaan/55/penuhi')
  cek(ulang.status === 409, `penuhi ulang PRM-0055 ditolak HTTP 409 — "${ulang.data.message}"`)
  cek(JSON.stringify(await stok()) === JSON.stringify(sebelum3), 'stok tidak berubah')
  const ilegal = await panggil('POST', '/permintaan/41/selesaikan')
  cek(ilegal.status === 409, `Diajukan -> Selesai ditolak HTTP 409 — "${ilegal.data.message}"`)
  const tolakSelesai = await panggil('POST', '/permintaan/1/tolak', { alasan: 'Uji tolak permintaan selesai' })
  cek(tolakSelesai.status === 409, 'menolak permintaan yang sudah Selesai ditolak HTTP 409')

  judul('SKENARIO 3b — klik ganda: dua request "penuhi" dikirim bersamaan')
  const baru = await panggil('POST', '/permintaan', {
    namaPemohon: 'Uji Klik Ganda',
    kontak: '081234567890',
    rumahSakitId: 2,
    dibutuhkanSebelum: new Date(Date.now() + 86400000).toISOString().slice(0, 10),
    detail: [{ golonganId: 7, jumlah: 2 }],
  })
  cek(baru.status === 201, `permintaan baru dibuat (${baru.data.data?.kode})`)
  const idBaru = baru.data.data.id
  await panggil('POST', `/permintaan/${idBaru}/verifikasi`)
  const stokO = (await stok())['O+']
  const [r1, r2] = await Promise.all([
    panggil('POST', `/permintaan/${idBaru}/penuhi`),
    panggil('POST', `/permintaan/${idBaru}/penuhi`),
  ])
  const kode = [r1.status, r2.status].sort().join(',')
  cek(kode === '200,409', `satu berhasil, satu ditolak (HTTP ${kode})`)
  cek((await stok())['O+'] === stokO - 2, 'stok O+ hanya berkurang 2 (bukan 4)')

  const selesai = await panggil('POST', `/permintaan/${idBaru}/selesaikan`)
  cek(selesai.status === 200 && selesai.data.data.alokasi.every((a) => a.statusKantong === 'TERPAKAI'), 'Dipenuhi -> Selesai, kantong menjadi TERPAKAI')

  // ---------------------------------------------------------------
  judul('VALIDASI — pesan error per field dari API')
  const invalid = await panggil('POST', '/permintaan', { namaPemohon: 'A', kontak: '123', detail: [] })
  cek(invalid.status === 400, 'HTTP 400')
  console.log('   ', invalid.data.errors)
  const dupGol = await panggil('POST', '/permintaan', {
    namaPemohon: 'Uji Duplikat',
    kontak: '081234567890',
    rumahSakitId: 1,
    dibutuhkanSebelum: new Date(Date.now() + 86400000).toISOString().slice(0, 10),
    detail: [{ golonganId: 1, jumlah: 1 }, { golonganId: 1, jumlah: 2 }],
  })
  cek(dupGol.status === 400 && dupGol.data.errors['detail.1.golonganId'], 'golongan ganda dalam satu permintaan ditolak')

  judul('ATURAN BATAS — donor belum melewati jeda 60 hari')
  const pendonor = await panggil('GET', '/pendonor?layak=tidak&limit=1')
  const target = pendonor.data.data[0]
  const donor = await panggil('POST', '/donasi', { pendonorId: target.id, beratBadan: 60, hemoglobin: 14, tekananDarah: '120/80', volumeMl: 350 })
  cek(donor.status === 422, `${target.nama} ditolak — "${donor.data.message}"`)
  const layak = await panggil('GET', '/pendonor?layak=ya&limit=1')
  const sebelumDonor = (await stok())[layak.data.data[0].golongan]
  const donorOk = await panggil('POST', '/donasi', { pendonorId: layak.data.data[0].id, beratBadan: 60, hemoglobin: 14, tekananDarah: '120/80', volumeMl: 350 })
  cek(donorOk.status === 201, `donasi ${layak.data.data[0].nama} tercatat (${donorOk.data.data?.kantong.kode})`)
  cek((await stok())[layak.data.data[0].golongan] === sebelumDonor + 1, 'stok bertambah 1')
  const donorDobel = await panggil('POST', '/donasi', { pendonorId: layak.data.data[0].id, beratBadan: 60, hemoglobin: 14, tekananDarah: '120/80', volumeMl: 350 })
  cek(donorDobel.status === 422, 'donasi kedua di hari yang sama ditolak')

  // ---------------------------------------------------------------
  judul('SKENARIO DASHBOARD — rekap cocok dengan seluruh data (semua halaman)')
  const dash = await panggil('GET', '/dashboard')
  const daftar = await panggil('GET', '/permintaan?limit=8')
  for (const item of dash.data.perStatus.items) {
    cek(item.jumlah === daftar.data.meta.statusCounts[item.status], `${item.label}: dashboard ${item.jumlah} = daftar ${daftar.data.meta.statusCounts[item.status]}`)
  }
  // Hitung manual dengan menelusuri SEMUA halaman untuk filter golongan O+
  const filter = 'golonganId=7'
  const pertama = await panggil('GET', `/permintaan?${filter}&limit=5`)
  const manual = {}
  for (let page = 1; page <= pertama.data.meta.totalPages; page++) {
    const hal = await panggil('GET', `/permintaan?${filter}&limit=5&page=${page}`)
    for (const row of hal.data.data) manual[row.status] = (manual[row.status] || 0) + 1
  }
  const counts = pertama.data.meta.statusCounts
  const cocok = Object.keys(manual).every((s) => manual[s] === counts[s])
  cek(cocok && counts.SEMUA === pertama.data.meta.total, `filter O+: ${pertama.data.meta.totalPages} halaman, rekap ${JSON.stringify(manual)} cocok`)
  const totalStokDash = dash.data.kartu.totalStok
  const totalStokGol = Object.values(await stok()).reduce((a, b) => a + b, 0)
  cek(totalStokDash === totalStokGol, `total stok dashboard ${totalStokDash} = jumlah stok per golongan ${totalStokGol}`)

  console.log(`\nHasil: ${lulus} lulus, ${gagal} gagal`)
  process.exit(gagal ? 1 : 0)
}

main().catch((e) => {
  console.error('Gagal menjalankan uji:', e.message)
  process.exit(1)
})

// Kode tampilan (PRM-0155, KTG-0381, PDN-0012) dibentuk dari id,
// sehingga tidak perlu kolom tambahan dan tidak mungkin bentrok.
export const PREFIX = {
  permintaan: 'PRM',
  kantong: 'KTG',
  pendonor: 'PDN',
  donasi: 'DNS',
}

export function buatKode(prefix, id) {
  return `${prefix}-${String(id).padStart(4, '0')}`
}

/** "PRM-0155" / "prm155" / "155" -> 155 ; selain itu null */
export function idDariKode(teks, prefix) {
  const cocok = String(teks).trim().match(new RegExp(`^(?:${prefix}-?)?0*(\\d+)$`, 'i'))
  return cocok ? Number(cocok[1]) : null
}

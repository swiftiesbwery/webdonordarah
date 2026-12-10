import 'dotenv/config' // harus paling atas: memuat .env sebelum modul lain dibaca
import app from './app.js'

const PORT = process.env.PORT || 3000

app.listen(PORT, () => {
  console.log(`DarahKita API berjalan di http://localhost:${PORT}`)
})

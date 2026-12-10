import dotenv from 'dotenv'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

dotenv.config()
dotenv.config({ path: resolve(dirname(fileURLToPath(import.meta.url)), '../../.env.local') })

const { default: app } = await import('./app.js')

const PORT = process.env.PORT || 3000

app.listen(PORT, () => {
  console.log(`DarahKita API berjalan di http://localhost:${PORT}`)
})

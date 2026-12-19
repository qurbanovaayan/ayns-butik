import 'dotenv/config'
import fs from 'fs'
import { db } from './firebase.js'

const snap = await db.collection('products').get()
const backup = snap.docs.map(d => ({ id: d.id, ...d.data() }))
fs.writeFileSync('products-backup.json', JSON.stringify(backup, null, 2))
console.log('Ehtiyat nüsxə saxlandı: products-backup.json')

let bad = 0
for (const d of snap.docs) {
  const { title, category, image } = d.data()
  let status = 'BOŞ'
  if (image) {
    try {
      const r = await fetch(image, { headers: { 'user-agent': 'Mozilla/5.0' } })
      status = r.status
    } catch {
      status = 'XƏTA'
    }
  }
  if (status !== 200) {
    bad++
    console.log(status, '|', category, '|', title, '|', image)
  }
}
console.log('Cəmi:', snap.size, '| Açılmayan:', bad)
process.exit(0)
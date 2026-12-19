import 'dotenv/config'
import fs from 'fs'
import { db, now } from './firebase.js'

const fixes = JSON.parse(fs.readFileSync('./fixes.json', 'utf8'))
console.log(fixes.length + ' məhsul yenilənəcək...')

let ok = 0
let failed = 0

for (const f of fixes) {
  try {
    await db.collection('products').doc(f.id).update({
      title: f.title,
      category: f.category,
      price: f.price,
      description: `Ayns Butik kolleksiyasından ${f.title.toLocaleLowerCase('az')}.`,
      updatedAt: now()
    })
    ok++
  } catch (e) {
    failed++
    console.log('Xəta:', f.id, f.title, '-', e.message)
  }
}

console.log(`Yeniləndi: ${ok} | Xəta: ${failed}`)
console.log('Heç bir məhsul silinmədi və yenidən yaradılmadı.')
process.exit(0)

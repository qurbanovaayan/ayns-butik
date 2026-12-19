
import 'dotenv/config'
import { db } from './firebase.js'

const snap = await db.collection('products').get()

console.log('CƏMİ MƏHSUL:', snap.size)

for (const doc of snap.docs) {
  const p = doc.data()

  console.log(
    `${doc.id} | ${p.title} | ${p.category} | ${p.image}`
  )
}

process.exit(0)

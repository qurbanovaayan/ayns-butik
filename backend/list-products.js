import 'dotenv/config'
import { db } from './firebase.js'

const p = await db.collection('products').get()
console.log('MƏHSULLAR:', p.size)
p.docs.slice(0, 15).forEach(d => console.log(' -', d.data().title, '|', d.data().category, '|', d.data().image))

const o = await db.collection('orders').limit(3).get()
console.log('SİFARİŞ NÜMUNƏSİ:')
o.docs.forEach(d => d.data().items.forEach(i => console.log(' -', i.title, '|', i.image)))
process.exit(0)
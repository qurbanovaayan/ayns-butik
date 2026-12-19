// backend/fix-orders.js  (mövcud kodlara toxunmur)
//   node fix-orders.js --dry   -> yalnız nəyi dəyişəcəyini göstərir
//   node fix-orders.js         -> yalnız demo sifarişləri düzəldir
//   node fix-orders.js --all   -> bütün sifarişləri düzəldir (real sifarişlər də daxil)
import 'dotenv/config'
import { db, now } from './firebase.js'

const dry = process.argv.includes('--dry')
const all = process.argv.includes('--all')

const prods = (await db.collection('products').get()).docs.map(d => d.data())
if (!prods.length) { console.log('Məhsul tapılmadı, dayandı.'); process.exit(1) }
const titles = new Set(prods.map(p => p.title))

// köhnə addakı ilk sözə görə eyni kateqoriyadan məhsul seç
const rules = [/^[sş]alvar/i, /^kofta/i, /^don/i, /^[əe]t[əe]k/i]
function pick(oldTitle) {
  const rule = rules.find(re => re.test(oldTitle))
  const pool = rule ? prods.filter(p => rule.test(p.category || '')) : []
  const list = pool.length ? pool : prods
  const n = parseInt(oldTitle.match(/\d+/)?.[0] || '0', 10)
  return list[n % list.length]
}

let fixed = 0, skippedReal = 0
const orders = await db.collection('orders').get()
for (const doc of orders.docs) {
  const o = doc.data()
  const items = o.items || []
  if (!items.some(i => !titles.has(i.title))) continue
  if (!all && !o.demo) { skippedReal++; continue }

  const next = items.map(i => {
    if (titles.has(i.title)) return i
    const p = pick(i.title)
    console.log('  ', i.title, '->', p.title)
    return { title: p.title, price: p.price, qty: i.qty, image: p.image || '' }
  })
  const total = next.reduce((s, i) => s + i.price * i.qty, 0)
  console.log(dry ? 'dəyişəcək ' : 'yeniləndi ', doc.id.slice(-6).toUpperCase(), 'cəmi:', o.total, '->', total)
  if (!dry) await doc.ref.update({ items: next, total, updatedAt: now() })
  fixed++
}

console.log(`\nBitdi. Düzəldilən sifariş: ${fixed}.`)
if (skippedReal) console.log(`Demo olmayan ${skippedReal} sifarişdə də köhnə məhsul adı var. Onları da düzəltmək üçün: node fix-orders.js --all`)
process.exit(0)
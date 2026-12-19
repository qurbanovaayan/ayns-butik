import 'dotenv/config'
import fs from 'node:fs'
import path from 'node:path'
import bcrypt from 'bcryptjs'
import { db, now } from './firebase.js'

const users = [
  ['Fidan Abdullayeva', 'fidan@ayns.az', '050 777 88 01', 'Bakı, Yasamal r., İnşaatçılar pr. 21'],
  ['Bəyaz Ömərova', 'beyaz@ayns.az', '055 222 33 02', 'Bakı, Nərimanov r., Təbriz küç. 45'],
  ['Telli İbişova', 'telli@ayns.az', '051 444 55 04', 'Xırdalan ş., Heydər Əliyev pr. 12'],
  ['Leyla Quliyeva', 'leyla@ayns.az', '070 333 44 03', 'Sumqayıt, 9-cu mkr., bina 14'],
  ['Aysel Həsənova', 'aysel@ayns.az', '050 111 22 05', 'Bakı, Nizami küç. 18'],
  ['Nərmin Rzayeva', 'nermin@ayns.az', '055 555 66 06', 'Bakı, Xətai r., Sarayevo küç. 9'],
  ['Günel Cəfərova', 'gunel@ayns.az', '070 666 77 07', 'Gəncə, Atatürk pr. 7'],
  ['Səbinə Babayeva', 'sebine@ayns.az', '051 888 99 08', 'Bakı, Binəqədi r., 8-ci mkr.'],
  ['Zeynəb Hüseynova', 'zeyneb@ayns.az', '050 999 00 09', 'Bakı, Nəsimi r., Azadlıq pr. 55'],
  ['Aynur İsmayılova', 'aynur@ayns.az', '055 123 45 10', 'Bakı, Səbail r., Badamdar şos. 3']
]

function parseLinklerTxt(filePath) {
  if (!fs.existsSync(filePath)) return {}
  const lines = fs.readFileSync(filePath, 'utf8').split(/\r?\n/)
  const groups = {}
  let current = 'genel'
  for (const raw of lines) {
    const line = raw.trim()
    if (!line) continue
    if (!line.startsWith('http')) {
      current = line.toLowerCase()
      if (!groups[current]) groups[current] = []
      continue
    }
    if (!groups[current]) groups[current] = []
    groups[current].push(line)
  }
  return groups
}

async function seed() {
  const hash = await bcrypt.hash('Ayns1234', 10)

  for (const [name, email, phone, address] of users) {
    const q = await db.collection('users').where('email', '==', email).limit(1).get()
    if (q.empty) {
      await db.collection('users').doc().set({
        name,
        email,
        phone,
        address,
        password: hash,
        role: 'user',
        favorites: [],
        createdAt: now(),
        updatedAt: now()
      })
      console.log('İstifadəçi əlavə olundu:', name)
    }
  }

  // İstəyə bağlı: linkler.txt-dəki linkləri saymaq/yoxlamaq (məhsulları silmir)
  const linklerPath = path.resolve(process.cwd(), 'linkler.txt')
  const groups = parseLinklerTxt(linklerPath)
  const directImages = Object.values(groups)
    .flat()
    .filter(u => u.includes('i.pinimg.com'))
  console.log(
    `linkler.txt oxundu: ${Object.keys(groups).length} qrup, birbaşa şəkil linki: ${directImages.length}`
  )

  const ps = await db.collection('products').limit(15).get()
  if (!ps.empty) {
    const existing = await db.collection('orders').where('demo', '==', true).limit(1).get()
    if (existing.empty) {
      const userDocs = await db.collection('users').where('email', 'in', users.map(x => x[1])).get()
      const docs = userDocs.docs.slice(0, 8)
      const p = ps.docs.map(d => ({ id: d.id, ...d.data() }))
      const pays = [
        ['card', 'Ödənilib', 'Visa', '4242'],
        ['cash', 'Gözləyir'],
        ['transfer', 'Gözləyir'],
        ['card', 'Ödənilib', 'Mastercard', '1881']
      ]
      const states = ['Yeni', 'Göndərildi', 'Çatdırıldı']

      for (let i = 0; i < docs.length; i++) {
        const u = docs[i].data()
        const items = [p[i % p.length], p[(i + 3) % p.length]].map(x => ({
          title: x.title,
          price: x.price,
          qty: 1 + (i % 2),
          image: x.image || ''
        }))
        const [method, status, brand, last4] = pays[i % pays.length]
        await db.collection('orders').doc().set({
          demo: true,
          user: docs[i].id,
          userName: u.name,
          items,
          total: items.reduce((s, x) => s + x.price * x.qty, 0),
          address: u.address,
          phone: u.phone,
          payment: { method, status, ...(brand ? { brand, last4 } : {}) },
          status: states[i % 3],
          createdAt: new Date(Date.now() - i * 86400000),
          updatedAt: now()
        })
      }
      console.log('Demo sifarişlər əlavə olundu.')
    }
  }

  console.log('Hazırdır! Bütün istifadəçilərin şifrəsi: Ayns1234')
  process.exit(0)
}

seed().catch(e => {
  console.error('Seed xətası:', e)
  process.exit(1)
})
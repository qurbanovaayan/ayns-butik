import 'dotenv/config'
import { db, now } from './firebase.js'

const items = [
  {
    id: '6rn31o9dFUiupbS8DqFx',
    title: 'Bej uzunqol kofta',
    category: 'Koftalar',
    price: 20,
    image: 'https://i.pinimg.com/564x/15/2f/5e/152f5eb8bce158a7d5cdec85bec8e759.jpg'
  },
  {
    id: '8g28vr1nTTLyH0ud2L3e',
    title: 'Tünd göy kofta uzunqol',
    category: 'Koftalar',
    price: 26,
    image: 'https://i.pinimg.com/564x/35/84/5b/35845bb8b9eef3787ad1432a2186ec68.jpg'
  },
  {
    id: 'ejU1UTQKQUbHBImbHyWZ',
    title: 'Mavi kofta',
    category: 'Koftalar',
    price: 22,
    image: 'https://i.pinimg.com/564x/86/7d/6c/867d6c3a86684370ba43bc975f64662e.jpg'
  },
  {
    id: 'vMpgf12kfqH2CIRopr8P',
    title: 'Bol cins ətək',
    category: 'Ətəklər',
    price: 31,
    image: 'https://i.pinimg.com/564x/39/c2/f3/39c2f3657e05d4ad4176504ca9039d78.jpg'
  }
]

for (const p of items) {
  const ref = db.collection('products').doc(p.id)
  const snap = await ref.get()
  const data = {
    title: p.title,
    category: p.category,
    price: p.price,
    image: p.image,
    description: `Ayns Butik kolleksiyasından ${p.title.toLocaleLowerCase('az')}.`,
    updatedAt: now()
  }
  if (snap.exists) {
    await ref.update(data)
    console.log('Yeniləndi:', p.title)
  } else {
    await ref.set({ ...data, createdAt: now() })
    console.log('Yenidən yaradıldı:', p.title)
  }
}

console.log('Hazırdır.')
process.exit(0)
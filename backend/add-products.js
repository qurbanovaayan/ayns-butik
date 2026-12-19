import 'dotenv/config'
import { db, now } from './firebase.js'

const colors = [
  ['Qara', 25, 25, 25], ['Ağ', 240, 240, 240], ['Boz', 130, 130, 130],
  ['Bej', 205, 185, 155], ['Krem', 235, 225, 200], ['Qəhvəyi', 105, 70, 45],
  ['Qırmızı', 180, 30, 40], ['Bordo', 100, 25, 40], ['Çəhrayı', 225, 150, 170],
  ['Narıncı', 220, 120, 40], ['Sarı', 225, 200, 60], ['Yaşıl', 70, 120, 70],
  ['Mavi', 90, 140, 200], ['Tünd göy', 30, 45, 90], ['Bənövşəyi', 120, 80, 150]
]

const groups = {
  'Koftalar': { type: 'kofta', price: [18, 28], pins: [
    '1064116218611495932', '1147362442596241092', '1133781274979758560',
    '954974296009465676', '1108026314614899662'
  ] },
  'Şalvarlar': { type: 'şalvar', price: [28, 35], pins: [
    '767934174006451039', '823736588096188123', '867998528219497174',
    '230879918391351725'
  ] },
  'Ətəklər': { type: 'ətək', price: [20, 26], pins: [
    '1099793171545343942', '1147292073902743625', '702069029455881477',
    '1118511257486178431'
  ] }
}

function colorName(hex) {
  if (!/^#[0-9a-f]{6}$/i.test(hex || '')) return ''
  const rgb = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16))
  const dist = c => rgb.reduce((s, v, i) => s + (v - c[i + 1]) ** 2, 0)
  return [...colors].sort((a, b) => dist(a) - dist(b))[0][0]
}

function priceFor(url, [min, max]) {
  let hash = 0
  for (const ch of url) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0
  return min + (hash % (max - min + 1))
}

async function pinInfo(id) {
  try {
    const res = await fetch(
      `https://widgets.pinterest.com/v3/pidgets/pins/info/?pin_ids=${id}`,
      { signal: AbortSignal.timeout(15000) }
    )
    const pin = (await res.json()).data?.[0]
    const image = pin?.images?.['564x']?.url ?? Object.values(pin?.images ?? {})[0]?.url
    return image ? { image, color: pin.dominant_color } : null
  } catch (e) {
    console.log('Xəta:', id, e.message)
    return null
  }
}

const existing = await db.collection('products').get()
const titles = new Set(existing.docs.map(d => d.data().title))
const images = new Set(existing.docs.map(d => d.data().image))
let added = 0

for (const [category, { type, price, pins }] of Object.entries(groups)) {
  for (const id of pins) {
    const url = `https://www.pinterest.com/pin/${id}/`
    const info = await pinInfo(id)
    if (!info) { console.log('Tapılmadı:', url); continue }
    if (images.has(info.image)) { console.log('Artıq var, keçildi:', url); continue }

    const base = [colorName(info.color), type].filter(Boolean).join(' ')
    const name = base[0].toLocaleUpperCase('az') + base.slice(1)
    let title = name, n = 1
    while (titles.has(title)) title = `${name} (model ${++n})`
    titles.add(title)
    images.add(info.image)

    await db.collection('products').doc().set({
      title,
      category,
      price: priceFor(url, price),
      image: info.image,
      description: `Ayns Butik kolleksiyasından ${title.toLocaleLowerCase('az')}.`,
      createdAt: now(),
      updatedAt: now()
    })
    added++
    console.log('Əlavə olundu:', title, '|', category)
  }
}

console.log('Cəmi əlavə olundu:', added)
process.exit(0)
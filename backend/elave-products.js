import 'dotenv/config'
import { readFile } from 'node:fs/promises'
import { db, now } from './firebase.js'

const cats = [
  { key: /^koftalar?$/i, category: 'Koftalar', type: 'kofta', price: [18, 28] },
  { key: /^[sş]alvar(lar)?$/i, category: 'Şalvarlar', type: 'şalvar', price: [28, 35] },
  { key: /^donlar?$/i, category: 'Donlar', type: 'don', price: [35, 48] },
  { key: /^[əe]t[əe]k(l[əe]r)?$/i, category: 'Ətəklər', type: 'ətək', price: [20, 26] },
  { key: /^ayaqqab/i, category: 'Ayaqqabılar', type: 'ayaqqabı', price: [35, 55] },
  { key: /^[uü]st/i, category: 'Üst geyimi', type: 'üst geyimi', price: [45, 65] },
  { key: /^aksesu/i, category: 'Aksesuarlar', type: 'aksesuar', price: [5, 10] },
  { key: /^[cç]anta/i, category: 'Çantalar', type: 'çanta', price: [22, 30] }
]

const colors = [
  ['Qara', 25, 25, 25], ['Ağ', 240, 240, 240], ['Boz', 130, 130, 130],
  ['Bej', 205, 185, 155], ['Krem', 235, 225, 200], ['Qəhvəyi', 105, 70, 45],
  ['Qırmızı', 180, 30, 40], ['Bordo', 100, 25, 40], ['Çəhrayı', 225, 150, 170],
  ['Narıncı', 220, 120, 40], ['Sarı', 225, 200, 60], ['Yaşıl', 70, 120, 70],
  ['Mavi', 90, 140, 200], ['Tünd göy', 30, 45, 90], ['Bənövşəyi', 120, 80, 150]
]

const sleep = ms => new Promise(r => setTimeout(r, ms))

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

function imgKey(url = '') {
  return url.replace(/^https?:\/\/i\.pinimg\.com\/[^/]+\//, '').split('?')[0]
}

async function pinInfo(url) {
  if (url.startsWith('https://i.pinimg.com/')) return { image: url, color: '' }
  const id = url.match(/pin\/(\d+)/)?.[1]
  if (!id) return null

  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const res = await fetch(
        `https://widgets.pinterest.com/v3/pidgets/pins/info/?pin_ids=${id}`,
        { signal: AbortSignal.timeout(15000) }
      )
      if (!res.ok) {
        await sleep(500)
        continue
      }
      const json = await res.json()
      const pin = json?.data?.[0]
      const imgs = pin?.images || {}
      const image =
        imgs['564x']?.url ||
        imgs['736x']?.url ||
        imgs['orig']?.url ||
        Object.values(imgs)[0]?.url

      return image ? { image, color: pin?.dominant_color || '' } : null
    } catch {
      await sleep(500)
    }
  }
  return null
}

function parseTokens(text) {
  // Hər URL-dən əvvəl/sonra yapışmış mətni ayırır
  const rawTokens = text
    .replace(/\u00a0/g, ' ')
    .split(/\s+/)
    .map(t => t.trim())
    .filter(Boolean)

  // Kateqoriya yalnız özündən SONRA ən azı 1 URL gəlirsə aktiv olur
  const items = []
  let pendingCat = null
  let activeCat = null

  for (let i = 0; i < rawTokens.length; i++) {
    const tok = rawTokens[i]
    if (tok.startsWith('https://')) {
      if (pendingCat) {
        activeCat = pendingCat
        pendingCat = null
      }
      if (!activeCat) {
        console.log('Kateqoriyasız link atlandı:', tok)
        continue
      }
      items.push({ url: tok, group: activeCat })
    } else {
      const matched = cats.find(c => c.key.test(tok))
      if (matched) {
        // Sonda tək qalan "çanta" kimi sözləri xəbərdarlıqla qeyd edirik
        const hasUrlAfter = rawTokens.slice(i + 1).some(x => x.startsWith('https://'))
        if (hasUrlAfter) {
          pendingCat = matched
        } else {
          console.log(`"${tok}" kateqoriyasından sonra link yoxdur, atlandı.`)
        }
      }
    }
  }
  return items
}

const args = process.argv.slice(2)
const apply = args.includes('--apply')
const fileIdx = args.indexOf('--file')
const filePath = fileIdx !== -1 && args[fileIdx + 1] ? args[fileIdx + 1] : './yeni-linkler.txt'

const text = await readFile(filePath, 'utf8')
const items = parseTokens(text)

const existing = await db.collection('products').get()
const existingKeys = new Set(existing.docs.map(d => imgKey(d.data().image || '')))
const used = {}
for (const d of existing.docs) {
  const t = d.data().title || ''
  const base = t.replace(/ \(model \d+\)$/, '')
  used[base] = (used[base] || 0) + 1
}

let added = 0, skipped = 0, failed = 0
for (const { url, group } of items) {
  const info = await pinInfo(url)
  if (!info) { console.log('Tapılmadı:', url); failed++; continue }

  const key = imgKey(info.image)
  if (key && existingKeys.has(key)) { console.log('Artıq var, atlandı:', url); skipped++; continue }

  const words = [colorName(info.color), group.type].filter(Boolean).join(' ') || group.type
  const name = words[0].toLocaleUpperCase('az') + words.slice(1)
  used[name] = (used[name] || 0) + 1
  const title = used[name] > 1 ? `${name} (model ${used[name]})` : name

  console.log(apply ? 'ƏLAVƏ OLUNUR:' : 'ÖNİZLƏMƏ:', title, '|', group.category, '|', info.image)
  if (apply) {
    await db.collection('products').doc().set({
      title,
      category: group.category,
      price: priceFor(url, group.price),
      image: info.image,
      description: `Ayns Butik kolleksiyasından ${title.toLocaleLowerCase('az')}.`,
      createdAt: now(),
      updatedAt: now()
    })
  }
  if (key) existingKeys.add(key)
  added++
  await sleep(200)
}

console.log(`\nFayl: ${filePath}`)
console.log(`${apply ? 'Əlavə olundu' : 'Əlavə olunacaq'}: ${added} | Artıq var: ${skipped} | Tapılmadı: ${failed}`)
console.log('Heç bir köhnə məhsul silinmədi və dəyişdirilmədi.')
process.exit(0)
import fs from 'fs'

const data = JSON.parse(fs.readFileSync('./products-backup.json', 'utf8'))

const baseCats = ['Koftalar', 'Şalvarlar', 'Donlar', 'Ətəklər', 'Ayaqqabılar', 'Üst geyimi', 'Aksesuarlar', 'Çantalar']
const cats = [...new Set([...baseCats, ...data.map(p => p.category).filter(Boolean)])]

const page = `<!doctype html>
<html lang="az"><head><meta charset="utf-8">
<title>Ayn'sbutik redaktor</title>
<style>
  body { font: 14px sans-serif; margin: 0; background: #fafafa; }
  header { position: sticky; top: 0; z-index: 9; background: #fff; border-bottom: 1px solid #ddd;
           padding: 10px 16px; display: flex; gap: 12px; align-items: center; flex-wrap: wrap; }
  button { padding: 8px 14px; font-size: 14px; cursor: pointer; }
  #grid { display: flex; flex-wrap: wrap; gap: 10px; padding: 16px; }
  .card { width: 190px; background: #fff; border: 2px solid #eee; border-radius: 10px; padding: 6px; }
  .card.changed { border-color: #2e9e5b; background: #f1fbf5; }
  .card img { width: 100%; height: 230px; object-fit: cover; border-radius: 8px; }
  .card input, .card select { width: 100%; box-sizing: border-box; margin-top: 4px; padding: 4px; }
  .id { color: #aaa; font-size: 10px; margin-top: 4px; }
</style></head>
<body>
<header>
  <b>Redaktor</b>
  <select id="filter"><option value="">Hamısı</option></select>
  <span id="count"></span>
  <button id="dl">fixes.json yüklə</button>
  <button id="reset">Bütün dəyişikliklərimi sil</button>
  <span style="color:#888">Yazdıqların brauzerdə avtomatik saxlanılır.</span>
</header>
<div id="grid"></div>
<script>
const data = __DATA__;
const cats = __CATS__;
const KEY = 'ayns-editor-v1';
let saved = {};
try { saved = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) {}

const grid = document.getElementById('grid');
const filter = document.getElementById('filter');
const count = document.getElementById('count');
cats.forEach(function (c) {
  const o = document.createElement('option');
  o.value = c; o.textContent = c; filter.appendChild(o);
});

const cards = data.map(function (p) {
  const s = saved[p.id] || {};
  const d = document.createElement('div');
  d.className = 'card';

  const img = document.createElement('img');
  img.src = p.image; img.loading = 'lazy';

  const t = document.createElement('input');
  t.value = s.title !== undefined ? s.title : p.title;

  const c = document.createElement('select');
  cats.forEach(function (x) {
    const o = document.createElement('option');
    o.value = x; o.textContent = x; c.appendChild(o);
  });
  c.value = s.category !== undefined ? s.category : p.category;

  const pr = document.createElement('input');
  pr.type = 'number';
  pr.value = s.price !== undefined ? s.price : p.price;

  const id = document.createElement('div');
  id.className = 'id'; id.textContent = p.id;

  d.append(img, t, c, pr, id);
  grid.appendChild(d);

  const card = { p: p, d: d, t: t, c: c, pr: pr };
  [t, c, pr].forEach(function (el) { el.addEventListener('input', update); });
  return card;
});

function isChanged(x) {
  return x.t.value.trim() !== x.p.title ||
         x.c.value !== x.p.category ||
         Number(x.pr.value) !== x.p.price;
}

function update() {
  const store = {};
  let n = 0;
  cards.forEach(function (x) {
    const ch = isChanged(x);
    x.d.classList.toggle('changed', ch);
    if (ch) {
      n++;
      store[x.p.id] = { title: x.t.value, category: x.c.value, price: Number(x.pr.value) };
    }
  });
  try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) {}
  count.textContent = 'Dəyişdirilən: ' + n + ' / ' + cards.length;
  applyFilter();
}

function applyFilter() {
  cards.forEach(function (x) {
    x.d.style.display = (!filter.value || x.c.value === filter.value) ? '' : 'none';
  });
}
filter.addEventListener('change', applyFilter);

document.getElementById('dl').onclick = function () {
  const out = cards.filter(isChanged).map(function (x) {
    return { id: x.p.id, title: x.t.value.trim(), category: x.c.value, price: Number(x.pr.value) };
  });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(out, null, 2)], { type: 'application/json' }));
  a.download = 'fixes.json';
  a.click();
};

document.getElementById('reset').onclick = function () {
  if (confirm('Bütün dəyişikliklərin silinsin?')) {
    try { localStorage.removeItem(KEY); } catch (e) {}
    location.reload();
  }
};

update();
</script>
</body></html>`

const safe = v => JSON.stringify(v).replace(/</g, '\\u003c')
fs.writeFileSync('editor.html', page.replace('__DATA__', () => safe(data)).replace('__CATS__', () => safe(cats)))
console.log('editor.html hazırdır (' + data.length + ' məhsul)')

import fs from 'fs';

const data = JSON.parse(fs.readFileSync('./products-backup.json', 'utf8'));
const cards = data.map(p => `
  <div style="width:180px;margin:8px;font:13px sans-serif">
    <img src="${p.image}" style="width:180px;height:220px;object-fit:cover;border-radius:8px">
    <div><b>${p.title}</b></div>
    <div style="color:#888">${p.category} · ${p.price} ₼</div>
    <div style="color:#bbb;font-size:11px">${p.id}</div>
  </div>`).join('');

fs.writeFileSync('preview.html',
  `<meta charset="utf-8"><body style="display:flex;flex-wrap:wrap">${cards}</body>`);
console.log(data.length + ' məhsul yazıldı');
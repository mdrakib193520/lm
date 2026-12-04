const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const SITE = path.join(ROOT, 'LOJA', 'www.evocencia.com');
const dir = path.join(SITE, 'products');
const catalog = {};

for (const f of fs.readdirSync(dir)) {
  if (!f.endsWith('.html')) continue;
  const t = fs.readFileSync(path.join(dir, f), 'utf8');
  const m = t.match(/<script[^>]*data-product-json[^>]*>([\s\S]*?)<\/script>/);
  if (!m) continue;
  let p;
  try { p = JSON.parse(m[1]).product; } catch { continue; }
  if (!p) continue;
  let img = p.featured_image || (p.images && p.images[0]) || '';
  if (img.startsWith('//')) img = 'https:' + img;
  for (const v of p.variants || []) {
    if (catalog[v.id]) continue;
    catalog[v.id] = {
      id: v.id,
      product_id: p.id,
      sku: v.sku || '',
      title: v.title === 'Default Title' ? p.title : `${p.title} - ${v.title}`,
      price: v.price,
      url: `/products/${p.handle}.html`,
      image: img,
    };
  }
}

const json = JSON.stringify(catalog);
fs.mkdirSync(path.join(SITE, 'dubai'), { recursive: true });
fs.mkdirSync(path.join(ROOT, 'api'), { recursive: true });
fs.writeFileSync(path.join(SITE, 'dubai', 'catalog.json'), json);
fs.writeFileSync(path.join(ROOT, 'api', '_catalog.json'), json);
console.log('Catalog variants:', Object.keys(catalog).length, 'bytes:', json.length);

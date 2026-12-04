// Servidor local de desenvolvimento que executa exatamente as mesmas funções da Vercel (api/*) + site estático.
const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const SITE = path.join(ROOT, 'LOJA', 'www.evocencia.com');

try {
  for (const l of fs.readFileSync(path.join(__dirname, '.env'), 'utf8').split(/\r?\n/)) {
    const m = l.match(/^\s*([A-Z_]+)\s*=\s*(.*)\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2];
  }
} catch {}

const PORT = +process.env.PORT || 8080;

const apiConfig = require(path.join(ROOT, 'api', 'config.js'));
const apiCheckout = require(path.join(ROOT, 'api', 'checkout.js'));
const apiOrder = require(path.join(ROOT, 'api', 'order', '[id].js'));
const apiWebhook = require(path.join(ROOT, 'api', 'webhook', 'unipay.js'));
const apiQr = require(path.join(ROOT, 'api', 'qr.js'));

const MIME = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif',
  '.svg': 'image/svg+xml', '.webp': 'image/webp', '.ico': 'image/x-icon',
  '.woff': 'font/woff', '.woff2': 'font/woff2', '.ttf': 'font/ttf',
};

function readBody(req) {
  return new Promise((ok) => {
    const ch = []; let n = 0;
    req.on('data', (d) => { n += d.length; if (n < 2e6) ch.push(d); });
    req.on('end', () => ok(Buffer.concat(ch).toString('utf8')));
  });
}

function wrapRes(res) {
  res.status = (code) => { res.statusCode = code; return res; };
  res.json = (obj) => {
    if (!res.getHeader('Content-Type')) res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(JSON.stringify(obj));
    return res;
  };
  res.send = (val) => {
    if (Buffer.isBuffer(val)) return res.end(val);
    if (typeof val === 'object') return res.json(val);
    return res.end(String(val));
  };
  return res;
}

function resolveFile(urlPath) {
  let p; try { p = decodeURIComponent(urlPath); } catch { p = urlPath; }
  p = p.replace(/\\/g, '/');
  if (p.includes('..')) return null;
  if (p === '/checkout' || p === '/checkout/' || p === '/a/checkout') p = '/checkout.html';
  if (p === '/cart' || p === '/cart/') p = '/cart.html';
  const clean = p.replace(/^\/+/, '');
  const cands = [clean, clean + '.html', clean.replace(/\/$/, '') + '/index.html', clean.replace('@', '%40')];
  const cdnIdx = clean.indexOf('/cdn/');
  if (cdnIdx > 0) {
    const fromCdn = clean.slice(cdnIdx + 1);
    cands.push(fromCdn, fromCdn.replace('@', '%40'));
  }
  if (clean === '') cands.unshift('index.html');
  for (const c of cands) {
    const f = path.join(SITE, c);
    try { if (fs.statSync(f).isFile()) return f; } catch {}
  }
  return null;
}

http.createServer(async (req, res) => {
  wrapRes(res);
  const u = new URL(req.url, 'http://localhost');
  const p = u.pathname;
  req.query = Object.fromEntries(u.searchParams.entries());
  if (req.method === 'POST') req.body = await readBody(req);

  try {
    if (p === '/api/config') return await apiConfig(req, res);
    if (p === '/api/checkout') return await apiCheckout(req, res);
    if (p === '/api/qr') return await apiQr(req, res);
    if (p === '/api/webhook/unipay') return await apiWebhook(req, res);
    if (p.startsWith('/api/order/')) {
      req.query.id = p.slice('/api/order/'.length);
      return await apiOrder(req, res);
    }

    const f = resolveFile(p);
    if (!f) { res.statusCode = 404; return res.end('Não encontrado'); }
    fs.readFile(f, (e, d) => {
      if (e) { res.statusCode = 404; return res.end('Não encontrado'); }
      res.writeHead(200, {
        'Content-Type': MIME[path.extname(f).toLowerCase()] || 'application/octet-stream',
        'Cache-Control': 'no-cache',
      });
      res.end(d);
    });
  } catch (e) {
    console.error(e);
    res.statusCode = 500;
    res.end('Erro interno');
  }
}).listen(PORT, () => console.log(`Dubai Essence (modo Vercel local) em http://localhost:${PORT}`));

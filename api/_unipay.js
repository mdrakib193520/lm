const API = (process.env.UNIPAY_API_URL || 'https://api.unipaybr.com').replace(/\/$/, '');

const SHIPPING = {
  pac:   { id: 'pac',   name: 'PAC',   days: '6 a 8 dias úteis', price: 0 },
  sedex: { id: 'sedex', name: 'Sedex', days: '4 a 5 dias úteis', price: 4990 },
  full:  { id: 'full',  name: 'Full',  days: '1 a 2 dias úteis', price: 7990 },
};

function authHeader() {
  const sk = process.env.UNIPAY_SECRET_KEY || '';
  return 'Basic ' + Buffer.from('x:' + sk).toString('base64');
}

async function unipay(method, path, body) {
  const r = await fetch(API + path, {
    method,
    headers: {
      Authorization: authHeader(),
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await r.text();
  let j;
  try { j = JSON.parse(text); } catch { j = { raw: text }; }
  return { status: r.status, body: j };
}

function cpfOk(c) {
  c = String(c).replace(/\D/g, '');
  if (c.length !== 11 || /^(\d)\1+$/.test(c)) return false;
  for (let t = 9; t < 11; t++) {
    let s = 0;
    for (let i = 0; i < t; i++) s += +c[i] * (t + 1 - i);
    if (((s * 10) % 11) % 10 !== +c[t]) return false;
  }
  return true;
}

function publicUrl(req) {
  if (process.env.PUBLIC_URL) return process.env.PUBLIC_URL.replace(/\/$/, '');
  const proto = req.headers['x-forwarded-proto'] || 'https';
  const host = req.headers['x-forwarded-host'] || req.headers.host || 'localhost:8080';
  return `${proto}://${host}`;
}

module.exports = { SHIPPING, unipay, cpfOk, publicUrl };

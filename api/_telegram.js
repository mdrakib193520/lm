function esc(s) {
  return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function brl(cents) {
  return (Number(cents || 0) / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

async function sendTelegram(text) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;
  if (!token || !chatId) return;
  try {
    const r = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: chatId, text, parse_mode: 'HTML' }),
    });
    if (!r.ok) console.error('[telegram]', r.status, await r.text());
  } catch (e) {
    console.error('[telegram]', e.message);
  }
}

function formatOrderMsg(header, o) {
  const a = o.address || {};
  const c = o.customer || {};
  const lines = (o.items || []).map((i) => `• ${i.quantity || i.qty}x ${esc(i.title)} (${brl(i.unitPrice || i.price)})`).join('\n');
  return [
    `<b>${esc(header)}</b>`,
    `Pedido: <code>${esc(o.orderId)}</code>`,
    `Status: <b>${esc(o.status)}</b>`,
    `Total: <b>${brl(o.total)}</b>` + (o.shippingName ? ` (Frete: ${esc(o.shippingName)})` : ''),
    '',
    '<b>Itens:</b>',
    lines || '-',
    '',
    '<b>Cliente:</b>',
    `Nome: ${esc(c.name)}`,
    `CPF: ${esc(c.cpf)}`,
    `WhatsApp: ${esc(c.phone)}`,
    `E-mail: ${esc(c.email)}`,
    '',
    '<b>Endereço (Correios):</b>',
    `${esc(a.street)}, ${esc(a.number || a.streetNumber)}` + (a.complement ? ` - ${esc(a.complement)}` : ''),
    `${esc(a.neighborhood)} - ${esc(a.city)}/${esc(a.state)}`,
    `CEP: <code>${esc(a.cep || a.zipCode)}</code>`,
  ].join('\n');
}

module.exports = { sendTelegram, formatOrderMsg };

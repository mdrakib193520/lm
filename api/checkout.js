const crypto = require('crypto');
const catalog = require('./_catalog.json');
const { SHIPPING, unipay, cpfOk, publicUrl } = require('./_unipay');
const { sendTelegram, formatOrderMsg } = require('./_telegram');

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ error: 'Método não permitido.' });

  try {
    const b = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
    const rawItems = Array.isArray(b.items) ? b.items : [];
    const items = [];
    for (const it of rawItems) {
      const prod = catalog[String(it.variant_id || it.id)];
      const qty = Math.max(1, parseInt(it.quantity, 10) || 1);
      if (prod) items.push({ ...prod, quantity: qty, line_price: prod.price * qty });
    }
    if (!items.length) return res.status(400).json({ error: 'Seu carrinho está vazio.' });

    const c = b.customer || {};
    const a = b.address || {};
    const cpf = String(c.cpf || '').replace(/\D/g, '');
    const phone = String(c.phone || '').replace(/\D/g, '');
    const cep = String(a.cep || '').replace(/\D/g, '');

    if (!c.name || c.name.trim().split(/\s+/).length < 2) return res.status(400).json({ error: 'Informe nome e sobrenome.' });
    if (!/^\S+@\S+\.\S+$/.test(c.email || '')) return res.status(400).json({ error: 'E-mail inválido.' });
    if (!cpfOk(cpf)) return res.status(400).json({ error: 'CPF inválido.' });
    if (phone.length < 10) return res.status(400).json({ error: 'Telefone inválido.' });
    if (cep.length !== 8 || !a.street || !a.number || !a.neighborhood || !a.city || !a.state) {
      return res.status(400).json({ error: 'Endereço incompleto.' });
    }

    const ship = SHIPPING[b.shipping];
    if (!ship) return res.status(400).json({ error: 'Escolha uma opção de frete.' });

    const subtotal = items.reduce((s, i) => s + i.line_price, 0);
    const total = subtotal + ship.price;
    const orderId = 'DE' + Date.now().toString(36).toUpperCase() + crypto.randomBytes(2).toString('hex').toUpperCase();
    const maxInst = Number(process.env.MAX_INSTALLMENTS) || 6;
    const ip = (req.headers['x-forwarded-for'] || req.socket?.remoteAddress || '127.0.0.1')
      .toString().split(',')[0].trim().replace('::ffff:', '').replace('::1', '127.0.0.1');

    if (b.method === 'card') {
      return res.status(400).json({ error: 'Pagamento com cartão temporariamente indisponível. Por favor, finalize via Pix.' });
    }

    const payload = {
      amount: total,
      paymentMethod: 'PIX',
      customer: {
        name: c.name.trim(),
        email: c.email.trim(),
        document: { number: cpf, type: 'CPF' },
        phone,
        externaRef: orderId,
      },
      shipping: {
        fee: ship.price,
        address: {
          street: a.street,
          streetNumber: String(a.number),
          complement: a.complement || '',
          zipCode: cep,
          neighborhood: a.neighborhood,
          city: a.city,
          state: a.state.toUpperCase(),
          country: 'br',
        },
      },
      items: items.map((i) => ({
        title: i.title.slice(0, 100),
        unitPrice: i.price,
        quantity: i.quantity,
        tangible: true,
        externalRef: String(i.sku || i.id),
      })),
      traceable: true,
      ip,
      postbackUrl: `${publicUrl(req)}/api/webhook/unipay`,
      metadata: { pedido_id: orderId, frete: ship.name },
      pix: { expiresInDays: 1 },
    };

    const r = await unipay('POST', '/api/user/transactions', payload);
    if (r.status >= 300 || !r.body?.data) {
      return res.status(502).json({
        error: 'Não foi possível processar o pagamento. ' + (typeof r.body?.message === 'string' ? r.body.message : 'Tente novamente.'),
        detail: r.body,
      });
    }

    const t = r.body.data;
    const status = String(t.status || '').toUpperCase();

    await sendTelegram(formatOrderMsg('🛒 Novo Pedido (Pix Gerado) - Dubai Essence', {
      orderId,
      status,
      total,
      shippingName: `${ship.name} (${ship.days})`,
      items,
      customer: { name: c.name.trim(), cpf, phone, email: c.email.trim() },
      address: { street: a.street, number: a.number, complement: a.complement, neighborhood: a.neighborhood, city: a.city, state: a.state.toUpperCase(), cep },
    }));

    return res.status(200).json({
      id: orderId,
      txId: t.id,
      status,
      method: 'pix',
      total,
      shipping: ship,
      pix: t.pix || null,
      refusedReason: t.refusedReason || null,
      items: items.map((i) => ({ title: i.title, qty: i.quantity, price: i.price })),
    });
  } catch (e) {
    console.error('[checkout]', e);
    return res.status(500).json({ error: 'Erro interno ao processar pagamento.' });
  }
};

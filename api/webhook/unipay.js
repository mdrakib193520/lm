const { unipay } = require('../_unipay');
const { sendTelegram, formatOrderMsg } = require('../_telegram');

module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ ok: false });
  const b = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
  const id = b.objectId || (b.data && b.data.id);
  if (id) {
    try {
      const r = await unipay('GET', '/api/user/transactions/' + encodeURIComponent(id));
      const t = r.body && r.body.data;
      const status = String((t && t.status) || '').toUpperCase();
      console.log('[webhook unipay]', id, status);
      if (t && (status === 'PAID' || status === 'AUTHORIZED')) {
        const meta = t.metadata || {};
        const addr = (t.shipping && t.shipping.address) || (t.customer && t.customer.address) || {};
        const cust = t.customer || {};
        await sendTelegram(formatOrderMsg('✅ PAGAMENTO CONFIRMADO - Enviar nos Correios', {
          orderId: meta.pedido_id || t.externalRef || t.id,
          status,
          total: t.amount,
          shippingName: meta.frete || '',
          items: t.items || [],
          customer: {
            name: cust.name,
            cpf: cust.document && cust.document.number,
            phone: cust.phone,
            email: cust.email,
          },
          address: addr,
        }));
      }
    } catch (e) {
      console.error('[webhook unipay]', e.message);
    }
  }
  return res.status(200).json({ ok: true });
};

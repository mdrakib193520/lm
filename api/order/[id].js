const { unipay } = require('../_unipay');

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const id = req.query.id;
  if (!id) return res.status(400).json({ error: 'ID ausente.' });
  try {
    const r = await unipay('GET', '/api/user/transactions/' + encodeURIComponent(id));
    if (r.status >= 300 || !r.body?.data) return res.status(404).json({ error: 'Transação não encontrada.' });
    const t = r.body.data;
    return res.status(200).json({
      txId: t.id,
      status: String(t.status || '').toUpperCase(),
      refusedReason: t.refusedReason || null,
    });
  } catch (e) {
    console.error('[order]', e);
    return res.status(500).json({ error: 'Erro ao consultar status.' });
  }
};

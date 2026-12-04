const QRCode = require('qrcode');

module.exports = async (req, res) => {
  const data = String(req.query.d || '').slice(0, 800);
  if (!data) return res.status(400).send('Dados ausentes');
  try {
    const png = await QRCode.toBuffer(data, { margin: 1, width: 280 });
    res.setHeader('Content-Type', 'image/png');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    return res.status(200).send(png);
  } catch {
    return res.status(500).send('Erro ao gerar QR Code');
  }
};

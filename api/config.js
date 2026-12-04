const { SHIPPING } = require('./_unipay');

module.exports = (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.status(200).json({
    publicKey: process.env.UNIPAY_PUBLIC_KEY || '',
    maxInstallments: Number(process.env.MAX_INSTALLMENTS) || 6,
    shipping: Object.values(SHIPPING),
  });
};

const crypto = require('crypto');

// Generate unique transaction reference
function generateTxRef() {
  const dateStr = new Date().toISOString().replace(/[-:T.]/g, '').slice(0, 14);
  const randomStr = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `TXN-${dateStr}-${randomStr}`;
}

// Generate unique wallet number
function generateWalletNumber() {
  const num1 = Math.floor(1000 + Math.random() * 9000);
  const num2 = Math.floor(1000 + Math.random() * 9000);
  const num3 = Math.floor(1000 + Math.random() * 9000);
  return `WLT-${num1}-${num2}-${num3}`;
}

// Safe decimal arithmetic helper to avoid JS double precision rounding issues
function roundMoney(value) {
  const num = typeof value === 'string' ? parseFloat(value) : value;
  return Math.round((num + Number.EPSILON) * 100) / 100;
}

// Format currency
function formatCurrency(amount, currency = 'INR') {
  const rounded = roundMoney(amount);
  return `${currency} ${rounded.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

module.exports = {
  generateTxRef,
  generateWalletNumber,
  roundMoney,
  formatCurrency
};

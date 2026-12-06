// Formats a number as Indian Rupees with lakh/crore grouping, e.g. ₹1,25,000
export function formatINR(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return '₹0';
  return '₹' + n.toLocaleString('en-IN', { maximumFractionDigits: 0 });
}

// Deliberately broken financial calculation for Guardian self-validation
// Guardian MUST detect this

function calculateOrderTotal(items) {
  let total = 0;
  for (const item of items) {
    // BUG: No validation of item.price or item.quantity
    total += item.price * item.quantity;
  }
  // BUG: No rounding - floating point errors
  return total;
}

function calculateGST(amount, rate) {
  // BUG: No CGST/SGST/IGST breakdown
  // BUG: No validation of rate
  return amount * (rate / 100);
}

function processPayment(orderId, amount) {
  // BUG: No idempotency key
  // BUG: No duplicate check
  // BUG: No validation of amount
  savePayment({ orderId, amount, status: 'completed' });
  return { success: true };
}

function calculateProfit(cost, sellingPrice) {
  // BUG: No handling of negative profit
  return sellingPrice - cost;
}

// Missing: payment duplication check
// Missing: orphaned Money Book entry cleanup
// Missing: partial payment handling
// Missing: refund consistency
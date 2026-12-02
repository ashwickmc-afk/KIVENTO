// Proper financial implementation - Guardian should NOT flag this

function calculateOrderTotal(items) {
  if (!Array.isArray(items)) {
    throw new Error('Items must be an array');
  }
  
  let total = 0;
  for (const item of items) {
    const price = Number(item.price);
    const quantity = Number(item.quantity);
    
    if (!Number.isFinite(price) || price < 0) {
      throw new Error(`Invalid price: ${item.price}`);
    }
    if (!Number.isFinite(quantity) || quantity < 0 || !Number.isInteger(quantity)) {
      throw new Error(`Invalid quantity: ${item.quantity}`);
    }
    
    total += price * quantity;
  }
  
  // Round to 2 decimal places to avoid floating point errors
  return Math.round(total * 100) / 100;
}

function calculateGST(amount, rate, type = 'intra') {
  const amt = Number(amount);
  const rt = Number(rate);
  
  if (!Number.isFinite(amt) || amt < 0) {
    throw new Error(`Invalid amount: ${amount}`);
  }
  if (!Number.isFinite(rt) || rt < 0 || rt > 100) {
    throw new Error(`Invalid GST rate: ${rate}`);
  }
  
  const gstAmount = Math.round(amt * (rt / 100) * 100) / 100;
  
  if (type === 'inter') {
    return { igst: gstAmount, cgst: 0, sgst: 0 };
  } else {
    const half = Math.round(gstAmount / 2 * 100) / 100;
    return { igst: 0, cgst: half, sgst: half };
  }
}

async function processPayment(orderId, amount, idempotencyKey) {
  const amt = Number(amount);
  if (!Number.isFinite(amt) || amt <= 0) {
    throw new Error(`Invalid amount: ${amount}`);
  }
  
  if (!idempotencyKey) {
    throw new Error('Idempotency key required');
  }
  
  // Check for duplicate
  const existing = await getPaymentByIdempotencyKey(idempotencyKey);
  if (existing) {
    return { success: true, duplicate: true, payment: existing };
  }
  
  const payment = await savePayment({ orderId, amount: amt, status: 'completed', idempotencyKey });
  return { success: true, payment };
}

function calculateProfit(cost, sellingPrice) {
  const c = Number(cost);
  const s = Number(sellingPrice);
  
  if (!Number.isFinite(c) || c < 0) {
    throw new Error(`Invalid cost: ${cost}`);
  }
  if (!Number.isFinite(s) || s < 0) {
    throw new Error(`Invalid selling price: ${sellingPrice}`);
  }
  
  const profit = s - c;
  // Return negative profit as-is (valid business case: loss)
  return Math.round(profit * 100) / 100;
}

function handlePartialPayment(order, paidAmount) {
  const total = calculateOrderTotal(order.items);
  const paid = Number(paidAmount);
  const due = Math.round((total - paid) * 100) / 100;
  
  return {
    total,
    paid: Math.round(paid * 100) / 100,
    due: due < 0 ? 0 : due,
    isFullyPaid: due <= 0
  };
}

function processRefund(paymentId, amount, reason) {
  const original = getPayment(paymentId);
  if (!original) {
    throw new Error('Payment not found');
  }
  
  const refundAmount = Number(amount);
  if (!Number.isFinite(refundAmount) || refundAmount <= 0) {
    throw new Error('Invalid refund amount');
  }
  
  if (refundAmount > original.amount) {
    throw new Error('Refund exceeds original payment');
  }
  
  // Create negative payment entry for consistency
  return savePayment({
    orderId: original.orderId,
    amount: -refundAmount,
    status: 'refunded',
    reason,
    originalPaymentId: paymentId
  });
}
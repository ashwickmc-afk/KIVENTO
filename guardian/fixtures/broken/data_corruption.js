// Deliberately broken data handling for Guardian self-validation
// Guardian MUST detect this

function saveOrder(order) {
  // BUG: No validation of order data
  // BUG: No duplicate ID check
  // BUG: No timestamp validation
  localStorage.setItem('order_' + order.id, JSON.stringify(order));
}

function deleteOrder(orderId) {
  // BUG: No cleanup of related Money Book entries
  // BUG: No cleanup of payments
  // BUG: No backup before deletion
  localStorage.removeItem('order_' + orderId);
}

function importCSV(csvData) {
  // BUG: No CSV parsing/escaping
  // BUG: No validation of imported data
  const rows = csvData.split('\n');
  for (const row of rows) {
    const [id, name, amount] = row.split(',');
    saveOrder({ id, name, amount: parseFloat(amount) });
  }
}

function generateId() {
  // BUG: No uniqueness check
  return Math.random().toString(36).substr(2, 9);
}

function backup() {
  // BUG: No verification of backup
  // BUG: No integrity check
  const data = {};
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    data[key] = localStorage.getItem(key);
  }
  return JSON.stringify(data);
}

function restore(backupData) {
  // BUG: No validation of backup data
  // BUG: No schema compatibility check
  localStorage.clear();
  const data = JSON.parse(backupData);
  for (const [key, value] of Object.entries(data)) {
    localStorage.setItem(key, value);
  }
}
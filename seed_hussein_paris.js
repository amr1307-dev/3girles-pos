import { getDb } from './server/database.js';
import crypto from 'crypto';

console.log('Initializing database tables...');
const db = getDb();

// Check if supplier already exists
const existing = db.prepare("SELECT * FROM suppliers WHERE name LIKE '%حسين باريس%' OR name LIKE '%كريم الشاطر%'").get();
let supplierId = existing ? existing.id : `SUP-${crypto.randomUUID().slice(0, 8)}`;

if (!existing) {
  console.log('Inserting supplier: حسين باريس (كريم الشاطر)');
  db.prepare(`
    INSERT INTO suppliers (id, name, phone, company, notes, opening_balance)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(
    supplierId,
    'حسين باريس (كريم الشاطر)',
    '01012345678',
    'باريس للجلود والمستورد',
    'كشف حساب تفصيلي - ص 48 من دفتر الحسابات اليدوي',
    51490
  );
} else {
  console.log('Supplier already exists with ID:', supplierId);
  // Clear old transactions for clean re-seed
  db.prepare("DELETE FROM supplier_transactions WHERE supplier_id = ?").run(supplierId);
  db.prepare("UPDATE suppliers SET opening_balance = 51490 WHERE id = ?").run(supplierId);
}

// Transactions from page 48
const transactions = [
  { type: 'invoice', date: '2026-06-15', amount: 2960, description: 'فاتورة مشتريات 15/6 (فا 2960)' },
  { type: 'payment', date: '2026-06-20', amount: 42570, description: 'دفعة مسددة للتاجر (دفعة 42570)' },
  { type: 'invoice', date: '2026-06-21', amount: 870, description: 'فاتورة مشتريات 12/6 (فا 870)' },
  { type: 'invoice', date: '2026-06-26', amount: 1020, description: 'فاتورة مشتريات 26/6 (فا 1020)' },
  { type: 'invoice', date: '2026-06-29', amount: 4230, description: 'فاتورة مشتريات 29/6 (فا 4230)' },
  { type: 'invoice', date: '2026-07-05', amount: 850, description: 'فاتورة مشتريات 5/7 (فا 850)' },
  { type: 'invoice', date: '2026-07-12', amount: 1680, description: 'فاتورة مشتريات 12/7 (فا 1680)' },
  { type: 'invoice', date: '2026-07-27', amount: 7820, description: 'فاتورة مشتريات 27/7 (فا 7820)' },
  { type: 'payment', date: '2026-07-28', amount: 5600, description: 'دفعة مسددة للتاجر (دفعة 5600)' },
  { type: 'payment', date: '2026-07-29', amount: 5750, description: 'دفعة مسددة أخيرة (دفعة 5750 - أعلى الصفحة)' },
];

console.log('Inserting transactions...');
const insertStmt = db.prepare(`
  INSERT INTO supplier_transactions (id, supplier_id, type, date, amount, currency, exchange_rate, amount_egp, description)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
`);

for (const tx of transactions) {
  const txId = `STX-${crypto.randomUUID().slice(0, 8)}`;
  insertStmt.run(txId, supplierId, tx.type, tx.date, tx.amount, 'EGP', 1, tx.amount, tx.description);
}

// Calculate and print current balance
const allTxs = db.prepare("SELECT * FROM supplier_transactions WHERE supplier_id = ? ORDER BY date ASC, created_at ASC").all(supplierId);
let bal = 51490;
for (const t of allTxs) {
  if (t.type === 'invoice') bal += t.amount_egp;
  else if (t.type === 'payment') bal -= t.amount_egp;
}

console.log('✅ Seed completed successfully!');
console.log(`Supplier: حسين باريس (كريم الشاطر) | ID: ${supplierId} | Current Net Balance: ${bal} EGP`);

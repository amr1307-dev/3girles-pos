import { getDb } from './server/database.js';
import crypto from 'crypto';

console.log('Initializing database connection...');
const db = getDb();

// Check if supplier already exists
const existing = db.prepare("SELECT * FROM suppliers WHERE name LIKE '%عاطف%' OR name LIKE '%ATEF%'").get();
let supplierId = existing ? existing.id : `SUP-${crypto.randomUUID().slice(0, 8)}`;

if (!existing) {
  console.log('Inserting new supplier: عاطف حزمات (ATEF LOUIS / عاطف لويس)');
  db.prepare(`
    INSERT INTO suppliers (id, name, phone, company, notes, opening_balance)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(
    supplierId,
    'عاطف حزمات (ATEF LOUIS)',
    '01022334455',
    'ATEF LOUIS - حزمات للجلود والمستورد',
    'إيصال سداد مطبوع بتاريخ 13/07/2026 (إجمالي الرصيد 56675 ج.م)',
    45035
  );
} else {
  console.log('Supplier Atef Louis already exists with ID:', supplierId);
  db.prepare("DELETE FROM supplier_transactions WHERE supplier_id = ?").run(supplierId);
  db.prepare("UPDATE suppliers SET opening_balance = 45035 WHERE id = ?").run(supplierId);
}

// Transactions from thermal receipt
const transactions = [
  { type: 'invoice', date: '2026-03-09', amount: 8055, description: 'فاتورة مشتريات 26-200-000645 (8055 ج.م)' },
  { type: 'invoice', date: '2026-03-24', amount: 1540, description: 'فاتورة مشتريات 26-200-000812 (1540 ج.م)' },
  { type: 'invoice', date: '2026-03-24', amount: 2445, description: 'فاتورة مشتريات 26-200-000813 (2445 ج.م)' },
  { type: 'invoice', date: '2026-04-01', amount: 5300, description: 'فاتورة مشتريات 26-200-000881 (5300 ج.م)' },
  { type: 'payment', date: '2026-07-13', amount: 5700, description: 'دفعة سداد نقدية (745 + 1540 + 2445 + 970)' },
];

console.log('Inserting transactions for Atef Louis...');
const insertStmt = db.prepare(`
  INSERT INTO supplier_transactions (id, supplier_id, type, date, amount, currency, exchange_rate, amount_egp, description)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
`);

for (const tx of transactions) {
  const txId = `STX-${crypto.randomUUID().slice(0, 8)}`;
  insertStmt.run(txId, supplierId, tx.type, tx.date, tx.amount, 'EGP', 1, tx.amount, tx.description);
}

// Calculate running balance
const allTxs = db.prepare("SELECT * FROM supplier_transactions WHERE supplier_id = ? ORDER BY date ASC, created_at ASC").all(supplierId);
let bal = 45035;
for (const t of allTxs) {
  if (t.type === 'invoice') bal += t.amount_egp;
  else if (t.type === 'payment') bal -= t.amount_egp;
}

console.log('✅ Atef Louis seed completed successfully!');
console.log(`Supplier: عاطف حزمات (ATEF LOUIS) | ID: ${supplierId} | Current Net Balance: ${bal} EGP`);

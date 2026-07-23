import { getDb } from './server/database.js';
import crypto from 'crypto';

console.log('Initializing database connection...');
const db = getDb();

// Check if supplier already exists
const existing = db.prepare("SELECT * FROM suppliers WHERE name LIKE '%صفوت%'").get();
let supplierId = existing ? existing.id : `SUP-${crypto.randomUUID().slice(0, 8)}`;

if (!existing) {
  console.log('Inserting new supplier: صفوت (مستورد جلود)');
  db.prepare(`
    INSERT INTO suppliers (id, name, phone, company, notes, opening_balance)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(
    supplierId,
    'صفوت (مستورد جلود)',
    '01033445566',
    'صفوت إمبورت للجلود والمستورد',
    'آخر دفعة مسددة له 200 يورو يوم 19/07 (المتبقي له 36000 ج.م)',
    46400
  );
} else {
  console.log('Supplier Safwat already exists with ID:', supplierId);
  db.prepare("DELETE FROM supplier_transactions WHERE supplier_id = ?").run(supplierId);
  db.prepare("UPDATE suppliers SET opening_balance = 46400 WHERE id = ?").run(supplierId);
}

// Transactions
const transactions = [
  { type: 'payment', date: '2026-07-19', amount: 200, currency: 'EUR', exchange_rate: 52.0, amount_egp: 10400, description: 'دفعة مسددة باليورو (200€ بسعر صرف 52.00 ج.م)' },
];

console.log('Inserting EUR transaction for Safwat...');
const insertStmt = db.prepare(`
  INSERT INTO supplier_transactions (id, supplier_id, type, date, amount, currency, exchange_rate, amount_egp, description)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
`);

for (const tx of transactions) {
  const txId = `STX-${crypto.randomUUID().slice(0, 8)}`;
  insertStmt.run(txId, supplierId, tx.type, tx.date, tx.amount, tx.currency, tx.exchange_rate, tx.amount_egp, tx.description);
}

// Calculate running balance
const allTxs = db.prepare("SELECT * FROM supplier_transactions WHERE supplier_id = ? ORDER BY date ASC, created_at ASC").all(supplierId);
let bal = 46400;
for (const t of allTxs) {
  if (t.type === 'invoice') bal += t.amount_egp;
  else if (t.type === 'payment') bal -= t.amount_egp;
}

console.log('✅ Safwat seed completed successfully!');
console.log(`Supplier: صفوت | ID: ${supplierId} | Current Net Balance: ${bal} EGP`);

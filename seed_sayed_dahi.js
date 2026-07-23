import { getDb } from './server/database.js';
import crypto from 'crypto';

console.log('Initializing database connection...');
const db = getDb();

// Check if supplier already exists
const existing = db.prepare("SELECT * FROM suppliers WHERE name LIKE '%سيد ضاحي%' OR name LIKE '%ضاحي%'").get();
let supplierId = existing ? existing.id : `SUP-${crypto.randomUUID().slice(0, 8)}`;

if (!existing) {
  console.log('Inserting new supplier: سيد ضاحي (كريم الشاطر / م. شيخ علي كادي)');
  db.prepare(`
    INSERT INTO suppliers (id, name, phone, company, notes, opening_balance)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(
    supplierId,
    'سيد ضاحي (كريم الشاطر)',
    '01098765432',
    'م. شيخ علي كادي - توريدات جلود',
    'كشف حساب تفصيلي - ص 24 من دفتر الحسابات اليدوي',
    64020
  );
} else {
  console.log('Supplier Sayed Dahi already exists with ID:', supplierId);
  db.prepare("DELETE FROM supplier_transactions WHERE supplier_id = ?").run(supplierId);
  db.prepare("UPDATE suppliers SET opening_balance = 64020 WHERE id = ?").run(supplierId);
}

// Transactions from page 24
const transactions = [
  { type: 'invoice', date: '2026-04-25', amount: 8190, description: 'فاتورة مشتريات (فا 8190)' },
  { type: 'invoice', date: '2026-04-27', amount: 18000, description: 'فاتورة مشتريات (فا 18000)' },
  { type: 'invoice', date: '2026-04-28', amount: 790, description: 'فاتورة 1210 - خصم 420 (+790)' },
  { type: 'payment', date: '2026-04-30', amount: 2630, description: 'مرتجع / خصم (مرتجع 2250 + 110)' },
  { type: 'payment', date: '2026-05-02', amount: 3110, description: 'دفعة مسددة للتاجر (دفعة 3110)' },
  { type: 'payment', date: '2026-05-05', amount: 6250, description: 'دفعة مسددة للتاجر (دفعة 6250)' },
  { type: 'payment', date: '2026-05-09', amount: 3100, description: 'فاتورة 11900 - سداد 15000 (-3100)' },
  { type: 'payment', date: '2026-05-12', amount: 1920, description: 'خصم / مسدد (فاتورة 4500 - 6420)' },
  { type: 'payment', date: '2026-05-15', amount: 6100, description: 'دفعة مسددة للتاجر (دفعة 6100)' },
  { type: 'invoice', date: '2026-05-19', amount: 830, description: 'فاتورة مشتريات (فا 830)' },
  { type: 'invoice', date: '2026-05-23', amount: 2330, description: 'فاتورة 4660 - سداد 2330 (+2330)' },
  { type: 'payment', date: '2026-05-26', amount: 5170, description: 'دفعة مسددة للتاجر (دفعة 5170)' },
  { type: 'invoice', date: '2026-05-28', amount: 4910, description: 'فاتورة مشتريات (فا 4910)' },
  { type: 'payment', date: '2026-06-02', amount: 8750, description: 'دفعة مسددة للتاجر (دفعة 8750)' },
  { type: 'invoice', date: '2026-06-06', amount: 6370, description: 'فاتورة مشتريات (فا 6370)' },
  { type: 'invoice', date: '2026-06-10', amount: 770, description: 'فاتورة مشتريات (فا 770)' },
  { type: 'payment', date: '2026-06-14', amount: 5260, description: 'دفعة مسددة للتاجر (دفعة 5260)' },
  { type: 'invoice', date: '2026-06-19', amount: 3558, description: 'فاتورة مشتريات (فا 3558)' },
  { type: 'invoice', date: '2026-07-11', amount: 4807, description: 'فاتورة مشتريات (فا 4807)' },
  { type: 'payment', date: '2026-07-16', amount: 8500, description: 'دفعة مسددة للتاجر (دفعة 8500)' },
];

console.log('Inserting 20 transactions for Sayed Dahi...');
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
let bal = 64020;
for (const t of allTxs) {
  if (t.type === 'invoice') bal += t.amount_egp;
  else if (t.type === 'payment') bal -= t.amount_egp;
}

console.log('✅ Sayed Dahi seed completed successfully!');
console.log(`Supplier: سيد ضاحي (كريم الشاطر) | ID: ${supplierId} | Current Net Balance: ${bal} EGP`);

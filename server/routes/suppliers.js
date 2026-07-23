import { getDb } from '../database.js';
import { requireAuth, requireAdmin } from './auth.js';
import crypto from 'crypto';

export function suppliersRoutes(app) {
  // Get list of all suppliers with calculated running balance
  app.get('/api/suppliers', requireAuth, (req, res) => {
    const db = getDb();
    const suppliers = db.prepare('SELECT * FROM suppliers ORDER BY name').all();
    const transactions = db.prepare('SELECT * FROM supplier_transactions ORDER BY date ASC, created_at ASC').all();

    const data = suppliers.map((s) => {
      const txs = transactions.filter((t) => t.supplier_id === s.id);
      let balance = s.opening_balance || 0;
      for (const t of txs) {
        if (t.type === 'invoice') balance += t.amount_egp;
        else if (t.type === 'payment') balance -= t.amount_egp;
      }
      return {
        ...s,
        current_balance: balance,
        transaction_count: txs.length,
      };
    });

    res.json({ data });
  });

  // Create new supplier
  app.post('/api/suppliers', requireAdmin, (req, res) => {
    const db = getDb();
    const { name, phone, company, notes, opening_balance } = req.body;
    if (!name) return res.status(400).json({ error: 'name is required' });
    const id = `SUP-${crypto.randomUUID().slice(0, 8)}`;
    
    try {
      db.prepare(`
        INSERT INTO suppliers (id, name, phone, company, notes, opening_balance)
        VALUES (?, ?, ?, ?, ?, ?)
      `).run(id, name, phone || null, company || null, notes || null, parseFloat(opening_balance) || 0);

      res.json({ success: true, id });
    } catch (e) {
      res.status(500).json({ error: e.message });
    }
  });

  // Update supplier
  app.put('/api/suppliers/:id', requireAdmin, (req, res) => {
    const db = getDb();
    const { name, phone, company, notes, opening_balance } = req.body;
    const existing = db.prepare('SELECT * FROM suppliers WHERE id = ?').get(req.params.id);
    if (!existing) return res.status(404).json({ error: 'not found' });

    db.prepare(`
      UPDATE suppliers SET name=?, phone=?, company=?, notes=?, opening_balance=? WHERE id=?
    `).run(
      name || existing.name,
      phone ?? existing.phone,
      company ?? existing.company,
      notes ?? existing.notes,
      opening_balance ?? existing.opening_balance,
      req.params.id
    );

    res.json({ success: true });
  });

  // Delete supplier
  app.delete('/api/suppliers/:id', requireAdmin, (req, res) => {
    const db = getDb();
    db.prepare('DELETE FROM supplier_transactions WHERE supplier_id = ?').run(req.params.id);
    const result = db.prepare('DELETE FROM suppliers WHERE id = ?').run(req.params.id);
    if (result.changes === 0) return res.status(404).json({ error: 'not found' });
    res.json({ success: true });
  });

  // Get transactions for a specific supplier
  app.get('/api/suppliers/:id/transactions', requireAuth, (req, res) => {
    const db = getDb();
    const supplier = db.prepare('SELECT * FROM suppliers WHERE id = ?').get(req.params.id);
    if (!supplier) return res.status(404).json({ error: 'supplier not found' });

    const transactions = db.prepare('SELECT * FROM supplier_transactions WHERE supplier_id = ? ORDER BY date ASC, created_at ASC').all(req.params.id);
    
    let runningBalance = supplier.opening_balance || 0;
    const items = transactions.map((t) => {
      if (t.type === 'invoice') runningBalance += t.amount_egp;
      else if (t.type === 'payment') runningBalance -= t.amount_egp;
      return {
        ...t,
        running_balance: runningBalance,
      };
    });

    res.json({ supplier, transactions: items, current_balance: runningBalance });
  });

  // Add transaction (invoice or payment) for a supplier
  app.post('/api/suppliers/:id/transactions', requireAuth, (req, res) => {
    const db = getDb();
    const { type, date, amount, currency, exchange_rate, amount_egp, description } = req.body;
    if (!type || !amount) return res.status(400).json({ error: 'type and amount are required' });

    const txId = `STX-${crypto.randomUUID().slice(0, 8)}`;
    const txDate = date || new Date().toISOString().slice(0, 10);
    const txCurrency = currency || 'EGP';
    const txRate = parseFloat(exchange_rate) || 1;
    const txEgp = parseFloat(amount_egp) || (parseFloat(amount) * txRate);

    try {
      db.prepare(`
        INSERT INTO supplier_transactions (id, supplier_id, type, date, amount, currency, exchange_rate, amount_egp, description)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(txId, req.params.id, type, txDate, parseFloat(amount), txCurrency, txRate, txEgp, description || null);

      res.json({ success: true, id: txId });
    } catch (e) {
      res.status(500).json({ error: e.message });
    }
  });

  // Edit existing transaction
  app.put('/api/suppliers/transactions/:txId', requireAdmin, (req, res) => {
    const db = getDb();
    const { type, date, amount, currency, exchange_rate, amount_egp, description } = req.body;
    const existing = db.prepare('SELECT * FROM supplier_transactions WHERE id = ?').get(req.params.txId);
    if (!existing) return res.status(404).json({ error: 'transaction not found' });

    const txType = type || existing.type;
    const txDate = date || existing.date;
    const txAmount = amount !== undefined ? parseFloat(amount) : existing.amount;
    const txCurrency = currency || existing.currency;
    const txRate = exchange_rate !== undefined ? parseFloat(exchange_rate) : existing.exchange_rate;
    const txEgp = amount_egp !== undefined ? parseFloat(amount_egp) : (txAmount * txRate);
    const txDesc = description !== undefined ? description : existing.description;

    try {
      db.prepare(`
        UPDATE supplier_transactions
        SET type=?, date=?, amount=?, currency=?, exchange_rate=?, amount_egp=?, description=?
        WHERE id=?
      `).run(txType, txDate, txAmount, txCurrency, txRate, txEgp, txDesc, req.params.txId);

      res.json({ success: true });
    } catch (e) {
      res.status(500).json({ error: e.message });
    }
  });

  // Delete single transaction
  app.delete('/api/suppliers/transactions/:txId', requireAdmin, (req, res) => {
    const db = getDb();
    const result = db.prepare('DELETE FROM supplier_transactions WHERE id = ?').run(req.params.txId);
    if (result.changes === 0) return res.status(404).json({ error: 'not found' });
    res.json({ success: true });
  });
}

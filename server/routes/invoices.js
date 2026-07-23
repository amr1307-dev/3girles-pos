import { getDb } from '../database.js';
import { requireAuth, requireAdmin } from './auth.js';

export function invoicesRoutes(app) {
  // List invoices
  app.get('/api/invoices', requireAuth, (req, res) => {
    const db = getDb();
    const { session_id, seller, date_from, date_to, limit = 100 } = req.query;
    let sql = 'SELECT * FROM invoices WHERE 1=1';
    const params = [];
    if (session_id) { sql += ' AND session_id = ?'; params.push(session_id); }
    if (seller) { sql += ' AND seller = ?'; params.push(seller); }
    if (date_from) { sql += ' AND created_at >= ?'; params.push(date_from); }
    if (date_to) { sql += ' AND created_at <= ?'; params.push(date_to); }
    sql += ' ORDER BY created_at DESC LIMIT ?';
    params.push(parseInt(limit) || 100);
    const rows = db.prepare(sql).all(...params);
    res.json({ data: rows, total: rows.length });
  });

  // Get single invoice
  app.get('/api/invoices/:id', requireAuth, (req, res) => {
    const db = getDb();
    const invoice = db.prepare('SELECT * FROM invoices WHERE id = ?').get(req.params.id);
    if (!invoice) return res.status(404).json({ error: 'not found' });
    invoice.items = JSON.parse(invoice.items || '[]');
    invoice.payments = JSON.parse(invoice.payments || '[]');
    res.json(invoice);
  });

  // Create invoice
  app.post('/api/invoices', requireAuth, (req, res) => {
    const db = getDb();
    const { id, invoice_number, session_id, seller, customer_id, customer_name, items, payments, subtotal, discount_type, discount_value, discount_amount, total, profit, status, notes } = req.body;
    const iid = id || crypto.randomUUID();
    const num = invoice_number || `INV-${Date.now()}`;
    
    // Add to sync queue for Postgres/ERPNext synchronization
    db.transaction(() => {
      db.prepare(`INSERT INTO invoices (id, invoice_number, session_id, seller, customer_id, customer_name, items, payments, subtotal, discount_type, discount_value, discount_amount, total, profit, status, notes)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
        .run(iid, num, session_id, seller || null, customer_id || null, customer_name || null, JSON.stringify(items || []), JSON.stringify(payments || []), subtotal || 0, discount_type || null, discount_value || 0, discount_amount || 0, total || 0, profit || 0, status || 'completed', notes || null);

      // Save to sync queue
      db.prepare('INSERT INTO sync_queue (id, entity, entity_id, action, data) VALUES (?, ?, ?, ?, ?)')
        .run(crypto.randomUUID(), 'invoice', iid, 'create', JSON.stringify(req.body));

      // Update customer stats
      if (customer_id) {
        const c = db.prepare('SELECT * FROM customers WHERE id = ?').get(customer_id);
        if (c) {
          db.prepare('UPDATE customers SET total_visits = total_visits + 1, total_spent = total_spent + ?, last_visit = datetime(\'now\') WHERE id = ?').run(total || 0, customer_id);
        }
      }

      // Decrement stock
      const stmt = db.prepare('UPDATE products SET stock = MAX(0, stock - ?) WHERE id = ?');
      for (const item of (items || [])) {
        const prodId = item.product?.id || item.product?.name;
        if (prodId) {
          stmt.run(item.quantity, prodId);
        }
      }
    })();

    res.json({ success: true, id: iid, invoice_number: num });
  });

  // Void/return invoice - Admin only!
  app.post('/api/invoices/:id/void', requireAdmin, (req, res) => {
    const db = getDb();
    const invoice = db.prepare('SELECT * FROM invoices WHERE id = ?').get(req.params.id);
    if (!invoice) return res.status(404).json({ error: 'not found' });
    if (invoice.status !== 'completed') return res.status(400).json({ error: 'already voided' });

    db.transaction(() => {
      // Restore stock
      const items = JSON.parse(invoice.items || '[]');
      const stmt = db.prepare('UPDATE products SET stock = stock + ? WHERE id = ?');
      for (const item of items) {
        const prodId = item.product?.id || item.product?.name;
        if (prodId) {
          stmt.run(item.quantity, prodId);
        }
      }

      db.prepare("UPDATE invoices SET status = 'voided', notes = ? WHERE id = ?").run(req.body.reason || null, req.params.id);

      // Add to sync queue
      db.prepare('INSERT INTO sync_queue (id, entity, entity_id, action, data) VALUES (?, ?, ?, ?, ?)')
        .run(crypto.randomUUID(), 'invoice', req.params.id, 'void', JSON.stringify({ reason: req.body.reason }));
    })();

    res.json({ success: true });
  });

  // Session summary
  app.get('/api/sessions/:id/summary', requireAuth, (req, res) => {
    const db = getDb();
    const session = db.prepare('SELECT * FROM sessions WHERE id = ?').get(req.params.id);
    if (!session) return res.status(404).json({ error: 'not found' });
    const invoices = db.prepare('SELECT * FROM invoices WHERE session_id = ? AND status = ?').all(req.params.id, 'completed');
    const totalSales = invoices.reduce((s, i) => s + i.total, 0);
    const totalProfit = invoices.reduce((s, i) => s + i.profit, 0);
    const paymentsByCurrency = {};
    for (const inv of invoices) {
      const payments = JSON.parse(inv.payments || '[]');
      for (const p of payments) {
        const key = p.currency || 'EGP';
        paymentsByCurrency[key] = (paymentsByCurrency[key] || 0) + (p.amount_egp || p.amount || 0);
      }
    }
    res.json({ ...session, total_sales: totalSales, total_profit: totalProfit, invoice_count: invoices.length, payments_by_currency: paymentsByCurrency });
  });
}

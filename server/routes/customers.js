import { getDb } from '../database.js';
import { requireAuth } from './auth.js';

export function customersRoutes(app) {
  app.get('/api/customers', requireAuth, (req, res) => {
    const db = getDb();
    const { search, limit = 50 } = req.query;
    let sql = 'SELECT * FROM customers WHERE 1=1';
    const params = [];
    if (search) { sql += ' AND (name LIKE ? OR phone LIKE ?)'; params.push(`%${search}%`, `%${search}%`); }
    sql += ' ORDER BY total_spent DESC LIMIT ?';
    params.push(parseInt(limit) || 50);
    res.json({ data: db.prepare(sql).all(...params) });
  });

  app.get('/api/customers/:id', requireAuth, (req, res) => {
    const db = getDb();
    const c = db.prepare('SELECT * FROM customers WHERE id = ?').get(req.params.id);
    if (!c) return res.status(404).json({ error: 'not found' });
    c.invoices = db.prepare('SELECT * FROM invoices WHERE customer_id = ? ORDER BY created_at DESC').all(req.params.id);
    res.json(c);
  });

  app.post('/api/customers', requireAuth, (req, res) => {
    const db = getDb();
    const { id, name, phone, email, nationality } = req.body;
    if (!name) return res.status(400).json({ error: 'name required' });
    const cid = id || crypto.randomUUID();
    db.prepare('INSERT OR IGNORE INTO customers (id, name, phone, email, nationality) VALUES (?, ?, ?, ?, ?)')
      .run(cid, name, phone || null, email || null, nationality || null);
    res.json({ success: true, id: cid });
  });

  app.put('/api/customers/:id', requireAuth, (req, res) => {
    const db = getDb();
    const { name, phone, email, nationality } = req.body;
    const existing = db.prepare('SELECT * FROM customers WHERE id = ?').get(req.params.id);
    if (!existing) return res.status(404).json({ error: 'not found' });
    db.prepare("UPDATE customers SET name=?, phone=?, email=?, nationality=?, updated_at=datetime('now') WHERE id=?")
      .run(name || existing.name, phone ?? existing.phone, email ?? existing.email, nationality ?? existing.nationality, req.params.id);
    res.json({ success: true });
  });
}

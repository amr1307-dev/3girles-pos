import { getDb } from '../database.js';
import { requireAuth, requireAdmin } from './auth.js';
import crypto from 'crypto';

export function reportsRoutes(app) {
  // Dashboard stats (accessible to auth, but profit is filtered for cashier)
  app.get('/api/reports/dashboard', requireAuth, (req, res) => {
    const db = getDb();
    const today = new Date().toISOString().split('T')[0];
    const todaySales = db.prepare("SELECT COUNT(*) as count, COALESCE(SUM(total),0) as total, COALESCE(SUM(profit),0) as profit FROM invoices WHERE status='completed' AND date(created_at) = ?").get(today);
    const totalProducts = db.prepare('SELECT COUNT(*) as count FROM products').get();
    const lowStock = db.prepare('SELECT COUNT(*) as count FROM products WHERE stock <= 5').get();
    const topProducts = db.prepare(`SELECT items FROM invoices WHERE status='completed' AND date(created_at) = ?`).all(today);
    
    const productMap = {};
    for (const row of topProducts) {
      const items = JSON.parse(row.items || '[]');
      for (const item of items) {
        const name = item.product?.item_name || item.product?.name || 'unknown';
        productMap[name] = (productMap[name] || 0) + (item.quantity || 0);
      }
    }
    const top5 = Object.entries(productMap).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([name, qty]) => ({ name, qty }));
    
    // Hide profit if user is not admin
    const profit = req.user.role === 'admin' ? todaySales.profit : 0;
    
    res.json({ 
      todaySales: { 
        count: todaySales.count, 
        total: todaySales.total, 
        profit: profit 
      }, 
      totalProducts: totalProducts.count, 
      lowStock: lowStock.count, 
      topProducts: top5 
    });
  });

  // Sales by product (Admin only)
  app.get('/api/reports/product-sales', requireAdmin, (req, res) => {
    const db = getDb();
    const { date_from, date_to } = req.query;
    let sql = "SELECT items FROM invoices WHERE status='completed'";
    const params = [];
    if (date_from) { sql += ' AND created_at >= ?'; params.push(date_from); }
    if (date_to) { sql += ' AND created_at <= ?'; params.push(date_to); }
    const rows = db.prepare(sql).all(...params);
    const productMap = {};
    for (const row of rows) {
      const items = JSON.parse(row.items || '[]');
      for (const item of items) {
        const key = item.product?.item_name || item.product?.name || 'unknown';
        productMap[key] = productMap[key] || { name: key, qty: 0, total: 0, profit: 0 };
        productMap[key].qty += item.quantity || 0;
        productMap[key].total += (item.selling_price || 0) * (item.quantity || 0);
        productMap[key].profit += ((item.selling_price || 0) - (item.cost_price || 0)) * (item.quantity || 0);
      }
    }
    
    res.json({ data: Object.values(productMap).sort((a, b) => b.total - a.total) });
  });

  // Audit log (Admin only to read)
  app.get('/api/audit', requireAdmin, (req, res) => {
    const db = getDb();
    const { limit = 50 } = req.query;
    res.json({ data: db.prepare('SELECT * FROM audit_log ORDER BY created_at DESC LIMIT ?').all(parseInt(limit) || 50) });
  });

  // Anyone logged in can write to audit log
  app.post('/api/audit', requireAuth, (req, res) => {
    const db = getDb();
    const { user, action, entity, entity_id, details } = req.body;
    db.prepare('INSERT INTO audit_log (id, user, action, entity, entity_id, details) VALUES (?, ?, ?, ?, ?, ?)')
      .run(crypto.randomUUID(), user || req.user.username, action, entity, entity_id || null, details || null);
    res.json({ success: true });
  });
}

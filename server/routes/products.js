import { getDb } from '../database.js';
import { requireAuth, requireAdmin } from './auth.js';

function mapProduct(row) {
  if (!row) return null;
  return {
    ...row,
    id: row.id,
    name: row.id,
    item_name: row.name_ar || row.name || '',
    item_group: row.category_id || '',
    standard_rate: row.price,
    cost_price: row.cost_price,
    categoryId: row.category_id,
    brandId: row.brand_id,
    barcode: row.barcode,
    description: row.description,
    image: row.image,
    stock: row.stock
  };
}

export function productsRoutes(app) {
  // List products
  app.get('/api/products', requireAuth, (req, res) => {
    const db = getDb();
    const { search, category_id, brand_id, limit = 100 } = req.query;
    let sql = 'SELECT * FROM products WHERE 1=1';
    const params = [];
    if (search) { sql += ' AND (name_ar LIKE ? OR barcode LIKE ?)'; params.push(`%${search}%`, `%${search}%`); }
    if (category_id) { sql += ' AND category_id = ?'; params.push(category_id); }
    if (brand_id) { sql += ' AND brand_id = ?'; params.push(brand_id); }
    sql += ' ORDER BY name_ar LIMIT ?';
    params.push(parseInt(limit) || 100);
    const rows = db.prepare(sql).all(...params);
    res.json({ data: rows.map(mapProduct), total: rows.length });
  });

  // Get product by barcode
  app.get('/api/products/barcode/:code', requireAuth, (req, res) => {
    const db = getDb();
    const product = db.prepare('SELECT * FROM products WHERE barcode = ?').get(req.params.code);
    if (!product) return res.status(404).json({ error: 'not found' });
    res.json(mapProduct(product));
  });

  // Get single product
  app.get('/api/products/:id', requireAuth, (req, res) => {
    const db = getDb();
    const product = db.prepare('SELECT * FROM products WHERE id = ?').get(req.params.id);
    if (!product) return res.status(404).json({ error: 'not found' });
    res.json(mapProduct(product));
  });

  // Create product
  app.post('/api/products', requireAdmin, (req, res) => {
    const db = getDb();
    const { id, name, name_ar, barcode, price, cost_price, category_id, brand_id, description, image, stock } = req.body;
    if (!name_ar) return res.status(400).json({ error: 'name_ar required' });
    const pid = id || `PROD-${crypto.randomUUID().slice(0, 8)}`;
    const bc = barcode || pid;
    try {
      db.prepare(`INSERT INTO products (id, name, name_ar, barcode, price, cost_price, category_id, brand_id, description, image, stock)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(pid, name || name_ar, name_ar, bc, price || 0, cost_price || 0, category_id || null, brand_id || null, description || null, image || null, stock || 0);
      res.json({ success: true, id: pid });
    } catch (e) {
      if (e.message.includes('UNIQUE')) return res.status(409).json({ error: 'barcode already exists' });
      res.status(500).json({ error: e.message });
    }
  });

  // Update product
  app.put('/api/products/:id', requireAdmin, (req, res) => {
    const db = getDb();
    const { name, name_ar, barcode, price, cost_price, category_id, brand_id, description, image, stock } = req.body;
    const existing = db.prepare('SELECT * FROM products WHERE id = ?').get(req.params.id);
    if (!existing) return res.status(404).json({ error: 'not found' });
    db.prepare(`UPDATE products SET name=?, name_ar=?, barcode=?, price=?, cost_price=?, category_id=?, brand_id=?, description=?, image=?, stock=?, updated_at=datetime('now') WHERE id=?`)
      .run(name || existing.name, name_ar || existing.name_ar, barcode || existing.barcode, price ?? existing.price, cost_price ?? existing.cost_price, category_id ?? existing.category_id, brand_id ?? existing.brand_id, description ?? existing.description, image ?? existing.image, stock ?? existing.stock, req.params.id);
    res.json({ success: true });
  });

  // Delete product
  app.delete('/api/products/:id', requireAdmin, (req, res) => {
    const db = getDb();
    const result = db.prepare('DELETE FROM products WHERE id = ?').run(req.params.id);
    if (result.changes === 0) return res.status(404).json({ error: 'not found' });
    res.json({ success: true });
  });
}

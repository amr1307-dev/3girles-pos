import { getDb } from '../database.js';
import { requireAuth, requireAdmin } from './auth.js';
import crypto from 'crypto';

const DEFAULT_CATS = [
  // — Root: Product types —
  { id: 'type-mixed', name: 'منتجات متنوعة', parent_id: null, icon: '📦' },
  { id: 'type-cross', name: 'كروس', parent_id: null, icon: '👜' },
  { id: 'type-bag-med', name: 'شنطة وسط', parent_id: null, icon: '👝' },
  { id: 'type-handbag', name: 'هاندباج', parent_id: null, icon: '👛' },
  { id: 'type-backpack', name: 'شنطة ظهر', parent_id: null, icon: '🎒' },
  { id: 'type-belt', name: 'حزام', parent_id: null, icon: '🔗' },
  { id: 'type-wallet', name: 'محفظة', parent_id: null, icon: '👛' },
  { id: 'type-pouch', name: 'بوك', parent_id: null, icon: '📦' },
  { id: 'type-cardholder', name: 'كارد هولدر', parent_id: null, icon: '💳' },
  { id: 'type-shoes', name: 'أحذية', parent_id: null, icon: '👞' },
  { id: 'type-slippers-l', name: 'شباشب جلد', parent_id: null, icon: '🩴' },
  { id: 'type-slippers-w', name: 'شباشب حريمي', parent_id: null, icon: '👡' },

  // — Root: Bag source categories —
  { id: 'src-imp', name: 'شنط مستورد', parent_id: null, icon: '🌍' },
  { id: 'src-half', name: 'شنط نصف مستورد', parent_id: null, icon: '🌏' },
  { id: 'src-egy', name: 'شنط مصري', parent_id: null, icon: '🇪🇬' },

  // — Root: Leather section —
  { id: 'leather', name: 'جلد طبيعي', parent_id: null, icon: '🧶' },
  { id: 'leather-cow', name: 'جلد بقري', parent_id: 'leather', icon: '🐄' },
  { id: 'leather-camel', name: 'جلد جمل', parent_id: 'leather', icon: '🐪' },
];

export function categoriesRoutes(app) {
  // Get all categories
  app.get('/api/categories', requireAuth, (req, res) => {
    const db = getDb();
    let rows = db.prepare('SELECT * FROM categories ORDER BY name ASC').all();

    if (rows.length === 0) {
      const insertStmt = db.prepare(`
        INSERT INTO categories (id, name, parent_id, icon) VALUES (?, ?, ?, ?)
      `);
      for (const cat of DEFAULT_CATS) {
        insertStmt.run(cat.id, cat.name, cat.parent_id, cat.icon);
      }
      rows = db.prepare('SELECT * FROM categories ORDER BY name ASC').all();
    }

    const data = rows.map((r) => ({
      id: r.id,
      name: r.name,
      parentId: r.parent_id,
      icon: r.icon || '📦',
    }));

    res.json({ data });
  });

  // Create new category (main or sub)
  app.post('/api/categories', requireAdmin, (req, res) => {
    const db = getDb();
    const { name, parentId, icon } = req.body;
    if (!name) return res.status(400).json({ error: 'name is required' });

    const id = `cat-${crypto.randomUUID().slice(0, 8)}`;
    try {
      db.prepare(`
        INSERT INTO categories (id, name, parent_id, icon) VALUES (?, ?, ?, ?)
      `).run(id, name.trim(), parentId || null, icon || '📦');

      res.json({ success: true, category: { id, name: name.trim(), parentId: parentId || null, icon: icon || '📦' } });
    } catch (e) {
      res.status(500).json({ error: e.message });
    }
  });

  // Edit category
  app.put('/api/categories/:id', requireAdmin, (req, res) => {
    const db = getDb();
    const { name, parentId, icon } = req.body;
    const existing = db.prepare('SELECT * FROM categories WHERE id = ?').get(req.params.id);
    if (!existing) return res.status(404).json({ error: 'category not found' });

    const newName = name !== undefined ? name.trim() : existing.name;
    const newParent = parentId !== undefined ? parentId : existing.parent_id;
    const newIcon = icon !== undefined ? icon : existing.icon;

    try {
      db.prepare(`
        UPDATE categories SET name = ?, parent_id = ?, icon = ? WHERE id = ?
      `).run(newName, newParent, newIcon, req.params.id);

      res.json({ success: true });
    } catch (e) {
      res.status(500).json({ error: e.message });
    }
  });

  // Delete category and sub-categories
  app.delete('/api/categories/:id', requireAdmin, (req, res) => {
    const db = getDb();
    try {
      db.prepare('DELETE FROM categories WHERE parent_id = ?').run(req.params.id);
      db.prepare('DELETE FROM categories WHERE id = ?').run(req.params.id);
      res.json({ success: true });
    } catch (e) {
      res.status(500).json({ error: e.message });
    }
  });
}

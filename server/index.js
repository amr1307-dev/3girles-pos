import express from 'express';
import cors from 'cors';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { getDb, closeDb } from './database.js';
import { productsRoutes } from './routes/products.js';
import { invoicesRoutes } from './routes/invoices.js';
import { customersRoutes } from './routes/customers.js';
import { authRoutes, hashPassword } from './routes/auth.js';
import { reportsRoutes } from './routes/reports.js';
import { printerRoutes } from './routes/printer.js';
import { syncRoutes } from './routes/sync.js';

import { suppliersRoutes } from './routes/suppliers.js';
import { categoriesRoutes } from './routes/categories.js';
import { updateRoutes } from './routes/updates.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = process.env.PORT || 3001;

const app = express();

app.use(cors());
app.use(express.json({ limit: '50mb' }));

// API routes
productsRoutes(app);
invoicesRoutes(app);
customersRoutes(app);
suppliersRoutes(app);
categoriesRoutes(app);
authRoutes(app);
reportsRoutes(app);
printerRoutes(app);
syncRoutes(app);
updateRoutes(app);

// Seed default admin user & demo products if empty
function seedDefaults() {
  const db = getDb();
  const count = db.prepare('SELECT COUNT(*) as c FROM users').get().c;
  if (count === 0) {
    db.prepare('INSERT INTO users (id, username, password, full_name, role) VALUES (?, ?, ?, ?, ?)')
      .run('admin-001', 'Administrator', hashPassword('admin'), 'مدير النظام', 'admin');
    db.prepare('INSERT INTO users (id, username, password, full_name, role) VALUES (?, ?, ?, ?, ?)')
      .run('admin-002', 'admin', hashPassword('admin'), 'مدير', 'admin');
    db.prepare('INSERT INTO users (id, username, password, full_name, role) VALUES (?, ?, ?, ?, ?)')
      .run('cashier-001', 'cashier', hashPassword('1234'), 'كاشير', 'cashier');
    console.log('✅ Default users seeded with hashed passwords');
  }

  const productCount = db.prepare('SELECT COUNT(*) as c FROM products').get().c;
  if (productCount === 0) {
    const insertProd = db.prepare(`
      INSERT INTO products (id, name, name_ar, barcode, price, cost_price, category_id, stock, description)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    insertProd.run('PROD-001', 'Genuine Leather Camel Bag', 'شنطة جلد جمل طبيعي', '1111111111111', 1500, 900, 'leather-camel', 15, 'High quality camel leather handbag');
    insertProd.run('PROD-002', 'Cow Leather Wallet', 'محفظة جلد بقري', '2222222222222', 400, 200, 'type-wallet', 25, 'Premium cow leather wallet for men');
    insertProd.run('PROD-003', 'Handcrafted Leather Belt', 'حزام جلد طبيعي هاند ميد', '3333333333333', 300, 150, 'type-belt', 30, 'Handcrafted authentic leather belt');
    insertProd.run('PROD-004', 'Egyptian Pyramids Souvenir', 'هدية تذكارية الأهرامات', '4444444444444', 100, 40, 'type-mixed', 100, 'Miniature Egyptian Pyramids souvenir');
    console.log('✅ Default demo products seeded');
  }

  const supCount = db.prepare('SELECT COUNT(*) as c FROM suppliers').get().c;
  if (supCount === 0) {
    const noby = 'SUP-NOBY';
    db.prepare(`INSERT INTO suppliers (id, name, phone, company, notes, opening_balance) VALUES (?, ?, ?, ?, ?, ?)`).run(noby, 'محمد النوبي', '01012345678', 'النوبي للجلود والمستورد', 'تاجر شنط ومحافظ مستوردة', 20000);
    
    // Sample transactions matching user request:
    db.prepare(`INSERT INTO supplier_transactions (id, supplier_id, type, date, amount, currency, exchange_rate, amount_egp, description) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`)
      .run('STX-001', noby, 'invoice', '2026-07-01', 9500, 'EGP', 1, 9500, 'فاتورة مشتريات شنط مستوردة');
    db.prepare(`INSERT INTO supplier_transactions (id, supplier_id, type, date, amount, currency, exchange_rate, amount_egp, description) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`)
      .run('STX-002', noby, 'payment', '2026-07-01', 100, 'USD', 48.5, 4850, 'دفعة دولار (100$)');
    db.prepare(`INSERT INTO supplier_transactions (id, supplier_id, type, date, amount, currency, exchange_rate, amount_egp, description) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`)
      .run('STX-003', noby, 'payment', '2026-07-08', 100, 'USD', 48.5, 4850, 'دفعة دولار (100$)');
    db.prepare(`INSERT INTO supplier_transactions (id, supplier_id, type, date, amount, currency, exchange_rate, amount_egp, description) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`)
      .run('STX-004', noby, 'payment', '2026-07-08', 100, 'EUR', 52.0, 5200, 'دفعة يورو (100€)');
    db.prepare(`INSERT INTO supplier_transactions (id, supplier_id, type, date, amount, currency, exchange_rate, amount_egp, description) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`)
      .run('STX-005', noby, 'invoice', '2026-07-08', 5000, 'EGP', 1, 5000, 'فاتورة بضاعة جلد جملي');
    db.prepare(`INSERT INTO supplier_transactions (id, supplier_id, type, date, amount, currency, exchange_rate, amount_egp, description) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`)
      .run('STX-006', noby, 'payment', '2026-07-15', 4500, 'EGP', 1, 4500, 'دفعة نقدي مصري');
      
    const demoSuppliers = [
      ['SUP-002', 'الحاج محمود الجارحي', '01122334455', 'الجارحي للأحذية والجلود', 'مورد أحذية نسائية', 15000],
      ['SUP-003', 'شركة البحر الأحمر للمستوردات', '01233445566', 'شركة البحر الأحمر', 'استيراد حقائب ومحافظ', 32000],
      ['SUP-004', 'مستوردين الغردقة المتحدة', '01055667788', 'الغردقة المتحدة', 'إكسسوارات وهدايا تذكارية', 8500],
      ['SUP-005', 'أحمد عبده للشنط', '01144556677', 'عبده ستورز', 'حقائب ظهر ومحافظ رجالي', 12000],
      ['SUP-006', 'مصنع الأهرام للجلود الطبيعية', '01277889900', 'مصنع الأهرام', 'أحزمة وجلود جملي', 25000],
      ['SUP-007', 'سامح تيكستيل للحقائب', '01088990011', 'سامح تيكستيل', 'شنط قماش وسفر', 6400],
      ['SUP-008', 'شركة النيل للهدايا البردية', '01199001122', 'النيل للهدايا', 'أوراق بردي وتماثيل', 18000],
      ['SUP-009', 'تارجت إمبورت جولد', '01200112233', 'تارجت جولد', 'محافظ جلد طبيعي ماركات', 45000],
      ['SUP-010', 'معرض الفيروز للسياحة والتحف', '01011223344', 'الفيروز غيفتس', 'تحف ونحاسيات', 11500],
      ['SUP-011', 'مصنع الكينج للاحزمة', '01133445566', 'الكينج لدرات', 'أحزمة جلد طبيعي حريمي ورجالي', 9200],
      ['SUP-012', 'شركة الصداقة للممنتجات الجلدية', '01244556677', 'الصداقة لدر', 'منتجات جلد طبيعي', 14000],
      ['SUP-013', 'خالد عبد الرازق للبضائع المستوردة', '01066778899', 'عبد الرازق', 'حقائب يد وكروس', 21000],
      ['SUP-014', 'مؤسسة الصحراء للتذكارات', '01177889900', 'الصحراء تذكارات', 'تذكارات هاند ميد', 7800],
      ['SUP-015', 'شركة طيبة للاستيراد والتصدير', '01288990011', 'طيبة إمبورت', 'شنط وسفر ومحافظ', 38000],
    ];
    for (const [sid, sname, sphone, scomp, snotes, sbal] of demoSuppliers) {
      db.prepare(`INSERT INTO suppliers (id, name, phone, company, notes, opening_balance) VALUES (?, ?, ?, ?, ?, ?)`).run(sid, sname, sphone, scomp, snotes, sbal);
    }
    console.log('✅ Demo suppliers and supplier transactions seeded');
  }
}
seedDefaults();

// Serve built frontend in production
const distPath = globalThis.__POS_DIST_DIR
  ? globalThis.__POS_DIST_DIR
  : path.join(__dirname, '..', 'dist');
if (fs.existsSync(distPath)) {
  app.use(express.static(distPath));
  // Fallback for SPA routing — serve index.html for non-API requests
  app.use((req, res, next) => {
    if (req.path.startsWith('/api')) return next();
    res.sendFile(path.join(distPath, 'index.html'), (err) => {
      if (err) next();
    });
  });
}

const HOST = process.env.HOST || '0.0.0.0';
const server = app.listen(PORT, HOST, () => {
  console.log(`✅ POS Server running at http://${HOST}:${PORT}`);
  console.log(`   API: http://${HOST}:${PORT}/api`);
});

// Graceful shutdown
const shutdown = () => { closeDb(); server.close(); };
process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);

// Export for Electron main process
export { closeDb };

import { getDb } from '../database.js';

let escposModule = null;

async function getEscpos() {
  if (!escposModule) {
    try { escposModule = await import('escpos'); } catch { return null; }
  }
  return escposModule;
}

export function printerRoutes(app) {
  // Test printer
  app.get('/api/printer/test', async (req, res) => {
    const escpos = await getEscpos();
    res.json({ status: escpos ? 'ok' : 'no_printer', message: escpos ? 'Printer module loaded' : 'escpos not installed' });
  });

  // Print receipt
  app.post('/api/printer/print', async (req, res) => {
    const { invoice_id } = req.body;
    if (!invoice_id) return res.status(400).json({ error: 'invoice_id required' });

    const db = getDb();
    const invoice = db.prepare('SELECT * FROM invoices WHERE id = ?').get(invoice_id);
    if (!invoice) return res.status(404).json({ error: 'invoice not found' });

    try {
      const result = await printReceipt(invoice);
      res.json({ success: true, result });
    } catch (e) {
      res.status(500).json({ error: e.message });
    }
  });

  // Print from JSON data
  app.post('/api/printer/print-data', async (req, res) => {
    const { data } = req.body;
    if (!data) return res.status(400).json({ error: 'data required' });
    try {
      const result = await printReceipt(data);
      res.json({ success: true, result });
    } catch (e) {
      res.status(500).json({ error: e.message });
    }
  });

  // Print text receipt (no hardware needed - for testing)
  app.post('/api/printer/preview', async (req, res) => {
    const { invoice_id } = req.body;
    if (!invoice_id) return res.status(400).json({ error: 'invoice_id required' });

    const db = getDb();
    const invoice = db.prepare('SELECT * FROM invoices WHERE id = ?').get(invoice_id);
    if (!invoice) return res.status(404).json({ error: 'invoice not found' });

    const items = typeof invoice.items === 'string' ? JSON.parse(invoice.items) : invoice.items || [];
    const payments = typeof invoice.payments === 'string' ? JSON.parse(invoice.payments) : invoice.payments || [];

    let text = '═════════════════════════════\n';
    text += '        3 GIRLES\n';
    text += '    مستحضرات جلدية\n';
    text += '═════════════════════════════\n';
    text += `التاريخ: ${new Date(invoice.created_at).toLocaleDateString('ar-EG')}\n`;
    text += `الفاتورة: ${invoice.invoice_number}\n`;
    text += `البائع: ${invoice.seller || '—'}\n`;
    text += '───────────────────────────\n';

    for (const item of items) {
      const name = item.product?.item_name || item.product?.name || '';
      const qty = item.quantity || 1;
      const price = item.selling_price * qty;
      text += `${name}\n`;
      text += `  ${qty} × ${item.selling_price?.toFixed(0)} = ${price.toFixed(0)} ج.م\n`;
    }

    text += '───────────────────────────\n';
    text += `الإجمالي: ${invoice.total?.toFixed(0)} ج.م\n`;

    if (invoice.discount_amount > 0) {
      text += `الخصم: ${invoice.discount_amount?.toFixed(0)} ج.م\n`;
    }

    for (const p of payments) {
      text += `${p.method === 'cash' ? 'نقداً' : 'بطاقة'}: ${(p.amount_egp || p.amount)?.toFixed(0)} ج.م\n`;
    }

    text += '═════════════════════════════\n';
    text += '    شكراً لتسوقكم\n';
    text += '        3Girles.com\n';
    text += '═════════════════════════════\n';

    res.json({ receipt: text });
  });
}

async function printReceipt(invoice) {
  const escpos = await getEscpos();
  if (!escpos) throw new Error('Printer not available (escpos not installed)');

  const USB = escpos.USB;
  const device = await USB.getDevice();
  const printer = await escpos.Printer(device);

  const items = typeof invoice.items === 'string' ? JSON.parse(invoice.items) : invoice.items || [];
  const payments = typeof invoice.payments === 'string' ? JSON.parse(invoice.payments) : invoice.payments || [];

  return new Promise((resolve, reject) => {
    printer
      .font('A').align('ct').style('B').size(1, 1)
      .text('3 GIRLES').text('مستحضرات جلدية')
      .text('───────────────────────────')
      .align('lt')
      .text(`التاريخ: ${new Date(invoice.created_at).toLocaleDateString('ar-EG')}`)
      .text(`الفاتورة: ${invoice.invoice_number}`)
      .text(`البائع: ${invoice.seller || '—'}`)
      .text('───────────────────────────')
      .style('B')
      .tableCustom([
        { text: 'الصنف', align: 'RIGHT', width: 0.4 },
        { text: 'العدد', align: 'CENTER', width: 0.2 },
        { text: 'السعر', align: 'LEFT', width: 0.4 },
      ]);

    for (const item of items) {
      printer.tableCustom([
        { text: (item.product?.item_name || item.product?.name || '').substring(0, 20), align: 'RIGHT', width: 0.4 },
        { text: String(item.quantity || 1), align: 'CENTER', width: 0.2 },
        { text: `${(item.selling_price * item.quantity).toFixed(0)} ج.م`, align: 'LEFT', width: 0.4 },
      ]);
    }

    printer.text('───────────────────────────').style('B');
    printer.text(`الإجمالي: ${invoice.total?.toFixed(0)} ج.م`);
    if (invoice.discount_amount > 0) {
      printer.text(`الخصم: ${invoice.discount_amount?.toFixed(0)} ج.م`);
    }
    printer.text('───────────────────────────');
    for (const p of payments) {
      printer.text(`${p.method === 'cash' ? 'نقداً' : 'بطاقة'}: ${(p.amount_egp || p.amount)?.toFixed(0)} ج.م`);
    }
    printer
      .align('ct')
      .text('───────────────────────────')
      .text('شكراً لتسوقكم').text('3Girles.com')
      .text('\n\n\n').cut()
      .close((err) => err ? reject(err) : resolve('printed'));
  });
}

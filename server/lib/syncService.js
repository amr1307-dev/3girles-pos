import { getDb } from '../database.js';

const localFetch = globalThis.fetch;

export class SyncService {
  static getConfigs() {
    const db = getDb();
    const rows = db.prepare('SELECT * FROM settings').all();
    const configs = {};
    for (const r of rows) {
      configs[r.key] = r.value;
    }
    return {
      url: configs.erpnext_url || 'http://localhost:8000',
      apiKey: configs.erpnext_api_key || '',
      apiSecret: configs.erpnext_api_secret || '',
      isConfigured: !!(configs.erpnext_api_key && configs.erpnext_api_secret)
    };
  }

  static async request(endpoint, method = 'GET', body = null) {
    const configs = this.getConfigs();
    if (!configs.isConfigured) {
      throw new Error('ERPNext API integration not configured');
    }

    const headers = {
      'Content-Type': 'application/json',
      'Authorization': `token ${configs.apiKey}:${configs.apiSecret}`
    };

    const url = `${configs.url.replace(/\/$/, '')}${endpoint}`;
    
    const response = await localFetch(url, {
      method,
      headers,
      body: body ? JSON.stringify(body) : null
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`ERPNext API Error ${response.status}: ${errorText}`);
    }

    return response.json();
  }

  // 1. Pull Products, Prices, and Stock from ERPNext
  static async pullCatalog() {
    const db = getDb();
    console.log('[Sync] Starting catalog pull...');
    
    // Fetch Products (Items in ERPNext)
    // ERPNext has Items. Let's pull Items that are enabled for sales
    const itemsRes = await this.request('/api/resource/Item?fields=["name","item_name","item_group","description","standard_rate","image","is_stock_item"]&limit=500');
    const items = itemsRes.data || [];
    
    // Fetch stock balances (Bin table in ERPNext contains actual stock)
    let stockMap = {};
    try {
      const stockRes = await this.request('/api/resource/Bin?fields=["item_code","actual_qty"]&limit=500');
      for (const bin of (stockRes.data || [])) {
        stockMap[bin.item_code] = bin.actual_qty || 0;
      }
    } catch (e) {
      console.warn('[Sync] Failed to fetch Bin table stock. Defaulting to local stock values.', e.message);
    }

    // Insert or update products in local SQLite database
    db.transaction(() => {
      // Keep track of synced item IDs to clean up old items if needed
      const syncedIds = [];
      
      const insertStmt = db.prepare(`
        INSERT INTO products (id, name, name_ar, barcode, price, cost_price, category_id, brand_id, description, image, stock, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
        ON CONFLICT(id) DO UPDATE SET
          name=excluded.name,
          name_ar=excluded.name_ar,
          barcode=excluded.barcode,
          price=excluded.price,
          cost_price=excluded.cost_price,
          description=excluded.description,
          image=excluded.image,
          stock=excluded.stock,
          updated_at=datetime('now')
      `);

      for (const item of items) {
        const id = item.name;
        const name = item.item_name || item.name;
        const name_ar = item.item_name || item.name; // Use standard item name for arabic if specific isn't provided
        const barcode = item.barcode || id;
        const price = item.standard_rate || 0;
        const cost_price = item.valuation_rate || 0;
        const category_id = item.item_group || '';
        const description = item.description || '';
        const image = item.image || '';
        const stock = stockMap[id] !== undefined ? parseInt(stockMap[id]) : 0;
        
        insertStmt.run(id, name, name_ar, barcode, price, cost_price, category_id, null, description, image, stock);
        syncedIds.push(id);
      }
    })();

    console.log(`[Sync] Successfully pulled and synced ${items.length} products locally.`);
    return { success: true, count: items.length };
  }

  // 2. Push Pending Invoices in the Sync Queue to ERPNext
  static async pushPendingInvoices() {
    const db = getDb();
    const pending = db.prepare("SELECT * FROM sync_queue WHERE entity = 'invoice' AND synced_at IS NULL").all();
    if (pending.length === 0) return { success: true, syncedCount: 0 };

    console.log(`[Sync] Pushing ${pending.length} pending invoices to ERPNext...`);
    let successCount = 0;

    for (const task of pending) {
      const invoice = db.prepare('SELECT * FROM invoices WHERE id = ?').get(task.entity_id);
      if (!invoice) {
        // Invoice doesn't exist, delete task
        db.prepare('DELETE FROM sync_queue WHERE id = ?').run(task.id);
        continue;
      }

      try {
        if (task.action === 'create') {
          const payload = JSON.parse(task.data);
          
          // Map local SQLite invoice to ERPNext standard "Sales Invoice" or custom "Tourist Sale Invoice"
          const erpInvoice = {
            naming_series: 'ACC-SINV-.YYYY.-',
            customer: payload.customer_name || 'Walk-in Customer',
            posting_date: new Date(invoice.created_at).toISOString().split('T')[0],
            due_date: new Date(invoice.created_at).toISOString().split('T')[0],
            selling_price_list: 'Standard Selling',
            currency: 'EGP',
            items: (payload.items || []).map((i) => ({
              item_code: i.product?.id || i.product?.name,
              qty: i.quantity,
              rate: i.selling_price,
              price_list_rate: i.product?.price || i.selling_price
            })),
            payments: (payload.payments || []).map((p) => ({
              mode_of_payment: p.method === 'cash' ? 'Cash' : 'Bank',
              amount: p.amount_egp || p.amount,
              account: p.method === 'cash' ? 'Cash - EGP' : 'Bank - EGP'
            })),
            is_pos: 1,
            update_stock: 1
          };

          // Post to ERPNext Sales Invoice
          const res = await this.request('/api/resource/Sales Invoice', 'POST', erpInvoice);
          
          // Submit the invoice in ERPNext to make it official and update stock
          if (res.data && res.data.name) {
            await this.request(`/api/resource/Sales Invoice/${res.data.name}`, 'PUT', { docstatus: 1 });
            console.log(`[Sync] Submitted Invoice ${invoice.invoice_number} as ERPNext Invoice: ${res.data.name}`);
          }
        } else if (task.action === 'void') {
          // Void the invoice in ERPNext
          // Find invoice by name/ID in ERPNext and cancel it
          console.log(`[Sync] Attempting to cancel/void Invoice ${invoice.invoice_number} in ERPNext...`);
          // Note: Cancelling a Sales Invoice in ERPNext requires setting docstatus = 2
          // First search for the invoice name in ERPNext using invoice number
          const searchRes = await this.request(`/api/resource/Sales Invoice?filters=[["Sales Invoice","customer_name","=","${invoice.customer_name || 'Walk-in Customer'}"]]`);
          if (searchRes.data && searchRes.data.length > 0) {
            const erpInvoiceName = searchRes.data[0].name;
            await this.request(`/api/resource/Sales Invoice/${erpInvoiceName}`, 'PUT', { docstatus: 2 });
            console.log(`[Sync] Cancelled ERPNext Invoice ${erpInvoiceName} due to local voiding.`);
          }
        }

        // Mark task as synced
        db.prepare("UPDATE sync_queue SET synced_at = datetime('now') WHERE id = ?").run(task.id);
        successCount++;

      } catch (err) {
        console.error(`[Sync] Failed to sync task ${task.id}:`, err.message);
        db.prepare('UPDATE sync_queue SET attempts = attempts + 1, error = ? WHERE id = ?')
          .run(err.message, task.id);
      }
    }

    return { success: true, syncedCount: successCount, totalCount: pending.length };
  }

  // 3. Main Sync Loop Trigger
  static async triggerSync() {
    const configs = this.getConfigs();
    if (!configs.isConfigured) {
      return { success: false, error: 'not_configured' };
    }

    try {
      const invoiceResult = await this.pushPendingInvoices();
      const catalogResult = await this.pullCatalog();
      
      return {
        success: true,
        invoicesSynced: invoiceResult.syncedCount,
        productsSynced: catalogResult.count
      };
    } catch (err) {
      console.error('[Sync] Active sync failed:', err.message);
      return { success: false, error: err.message };
    }
  }
}

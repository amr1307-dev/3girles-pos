import { SyncService } from '../lib/syncService.js';
import { getDb } from '../database.js';
import { requireAuth, requireAdmin } from './auth.js';

export function syncRoutes(app) {
  // Get current sync queue status
  app.get('/api/sync/status', requireAuth, (req, res) => {
    const db = getDb();
    try {
      const pendingCountRow = db.prepare("SELECT COUNT(*) as count FROM sync_queue WHERE synced_at IS NULL").get();
      const configs = SyncService.getConfigs();
      res.json({
        pendingCount: pendingCountRow.count,
        erpnextUrl: configs.url,
        isConfigured: configs.isConfigured
      });
    } catch (e) {
      res.status(500).json({ error: e.message });
    }
  });

  // Trigger manual sync loop
  app.post('/api/sync/trigger', requireAuth, async (req, res) => {
    try {
      const result = await SyncService.triggerSync();
      if (result.success) {
        res.json(result);
      } else {
        res.status(400).json({ error: result.error });
      }
    } catch (e) {
      res.status(500).json({ error: e.message });
    }
  });

  // Save ERPNext configuration (Admin only)
  app.post('/api/sync/config', requireAdmin, (req, res) => {
    const db = getDb();
    const { url, apiKey, apiSecret } = req.body;
    
    if (!url) return res.status(400).json({ error: 'url required' });

    try {
      db.transaction(() => {
        db.prepare("INSERT OR REPLACE INTO settings (key, value) VALUES ('erpnext_url', ?)").run(url);
        if (apiKey !== undefined) {
          db.prepare("INSERT OR REPLACE INTO settings (key, value) VALUES ('erpnext_api_key', ?)").run(apiKey);
        }
        if (apiSecret !== undefined) {
          db.prepare("INSERT OR REPLACE INTO settings (key, value) VALUES ('erpnext_api_secret', ?)").run(apiSecret);
        }
      })();
      res.json({ success: true });
    } catch (e) {
      res.status(500).json({ error: e.message });
    }
  });
}

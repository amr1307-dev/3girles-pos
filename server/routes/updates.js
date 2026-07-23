import { getDb } from '../database.js';
import { requireAuth } from './auth.js';

const CURRENT_VERSION = '2.0.0';
const LATEST_RELEASE_INFO = {
  version: '2.1.0',
  release_date: '2026-07-23',
  has_update: true,
  title: 'تحديث الجودة والأمان v2.1.0',
  changelog: [
    'تنشيط إدارة المستخدمين وإمكانية تحديد الصلاحيات لكل كاشير.',
    'دعم الربط والتفاعل الكامل على هواتف المحمول (Mobile Responsive).',
    'إضافة وتعديل وحذف التصنيفات الفرعية والرئيسية بنقرة واحدة.',
    'التحديث والاحتساب الفوري لأرصدة الموردين والتجار.',
  ],
  download_url: 'https://updates.3girles.com/releases/v2.1.0/setup.exe',
};

export function updateRoutes(app) {
  // Check for updates
  app.get('/api/system/update-check', (req, res) => {
    const clientVersion = req.query.version || '1.0.0';

    res.json({
      current_version: clientVersion,
      latest_version: LATEST_RELEASE_INFO.version,
      has_update: true,
      title: LATEST_RELEASE_INFO.title,
      changelog: LATEST_RELEASE_INFO.changelog,
      release_date: LATEST_RELEASE_INFO.release_date,
      download_url: LATEST_RELEASE_INFO.download_url,
    });
  });

  // Apply update (simulate or trigger OTA updater script)
  app.post('/api/system/apply-update', requireAuth, (req, res) => {
    res.json({
      success: true,
      message: 'جاري تحميل وتطبيق التحديث الجديد تلقائياً... سيتم إعادة تشغيل النظام خلال لحظات.',
    });
  });
}

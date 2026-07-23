import { useState, useEffect } from 'react';
import { CURRENCIES, invalidateRateCache } from '../lib/currency';
import { useRateStore } from '../stores/rateStore';
import { useAuthStore } from '../stores/authStore';
import { api } from '../lib/api';
import { downloadBackup, importBackup } from '../lib/backup';
import type { CurrencyCode } from '../types';

const SYMBOLS: Record<string, string> = { EGP: 'ج.م', USD: '$', EUR: '€', GBP: '£' };
const NAMES: Record<string, string> = { EGP: 'جنيه مصري', USD: 'دولار أمريكي', EUR: 'يورو', GBP: 'جنيه إسترليني' };

export function Settings({ onBack }: { onBack: () => void }) {
  const rates = useRateStore((s) => s.rates);
  const setRate = useRateStore((s) => s.setRate);
  const [values, setValues] = useState<Record<string, string>>(() => {
    const v: Record<string, string> = {};
    for (const c of CURRENCIES) v[c] = String(rates[c]);
    return v;
  });
  const [msg, setMsg] = useState<string | null>(null);
  const [msgType, setMsgType] = useState<'success' | 'error'>('success');
  const isAdmin = useAuthStore((s) => s.isAdmin)();

  const [erpnextUrl, setErpnextUrl] = useState('http://localhost:8000');
  const [apiKey, setApiKey] = useState('');
  const [apiSecret, setApiSecret] = useState('');

  useEffect(() => {
    api.getSyncStatus().then((status: any) => {
      setErpnextUrl(status.erpnextUrl || 'http://localhost:8000');
    }).catch(() => {});
  }, []);

  const showMsg = (text: string, type: 'success' | 'error') => {
    setMsg(text); setMsgType(type);
    setTimeout(() => setMsg(null), 3000);
  };

  const handleSaveRates = () => {
    for (const c of CURRENCIES) {
      const v = parseFloat(values[c]);
      if (v > 0) setRate(c as CurrencyCode, v);
    }
    invalidateRateCache();
    showMsg('✓ تم حفظ أسعار الصرف', 'success');
  };

  const handleSaveSyncConfig = async () => {
    try {
      await api.saveSyncConfig({
        url: erpnextUrl,
        apiKey: apiKey || undefined,
        apiSecret: apiSecret || undefined
      });
      showMsg('✓ تم حفظ إعدادات المزامنة', 'success');
      setApiKey('');
      setApiSecret('');
    } catch (e: any) {
      showMsg(`✗ فشل حفظ الإعدادات: ${e.message}`, 'error');
    }
  };

  const handleImport = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    input.onchange = async () => {
      if (!input.files?.[0]) return;
      if (!confirm('تحذير: سيتم استبدال جميع البيانات الحالية بالبيانات المستوردة. هل أنت متأكد؟')) return;
      const result = await importBackup(input.files[0]);
      if (result.ok) {
        showMsg('✓ تم استيراد البيانات. أعد تحميل الصفحة.', 'success');
        setTimeout(() => window.location.reload(), 1500);
      } else {
        showMsg(`✗ ${result.error}`, 'error');
      }
    };
    input.click();
  };

  return (
    <div className="min-h-screen" dir="rtl">
      <header className="bg-white border-b border-surface-border px-6 py-4 flex items-center gap-3">
        <button onClick={onBack} className="btn-ghost text-sm px-3 py-1.5">← الرئيسية</button>
        <div className="w-8 h-8 rounded-lg bg-brand-600 text-white flex items-center justify-center text-xs font-bold">3G</div>
        <h1 className="font-bold text-zinc-900">الإعدادات</h1>
      </header>

      <main className="max-w-lg mx-auto p-6 space-y-5">
        {msg && (
          <div className={`px-4 py-3 rounded-xl text-sm font-medium ${
            msgType === 'success' ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
          }`}>{msg}</div>
        )}

        {/* Exchange rates */}
        <div className="card p-5">
          <div className="flex items-center gap-2 mb-4">
            <span className="w-2 h-2 rounded-full bg-amber-500" />
            <span className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">أسعار الصرف</span>
          </div>
          <div className="space-y-3">
            {CURRENCIES.filter((c) => c !== 'EGP').map((c) => (
              <div key={c} className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl bg-amber-50 flex flex-col items-center justify-center shrink-0">
                  <span className="text-sm font-bold text-amber-700">{SYMBOLS[c]}</span>
                </div>
                <div className="flex-1">
                  <div className="text-xs text-zinc-500 mb-0.5">{NAMES[c]} → جنيه مصري</div>
                  <input type="number" step="0.01" min="0.01"
                    className="input-field"
                    value={values[c]}
                    onChange={(e) => setValues({ ...values, [c]: e.target.value })} />
                </div>
              </div>
            ))}
          </div>
          <button onClick={handleSaveRates} className="mt-5 w-full btn-primary">حفظ</button>
        </div>

        {/* Sync Settings (Admin only) */}
        {isAdmin && (
          <div className="card p-5">
            <div className="flex items-center gap-2 mb-4">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              <span className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">الربط والمزامنة مع ERPNext</span>
            </div>
            <div className="space-y-3">
              <div>
                <label className="text-xs text-zinc-500 block mb-1">رابط خادم ERPNext المركزي</label>
                <input type="text"
                  className="input-field text-left font-mono"
                  placeholder="http://localhost:8000"
                  value={erpnextUrl}
                  onChange={(e) => setErpnextUrl(e.target.value)} />
              </div>
              <div>
                <label className="text-xs text-zinc-500 block mb-1">API Key</label>
                <input type="text"
                  className="input-field text-left font-mono"
                  placeholder="أدخل مفتاح الواجهة البرمجية"
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)} />
              </div>
              <div>
                <label className="text-xs text-zinc-500 block mb-1">API Secret</label>
                <input type="password"
                  className="input-field text-left font-mono"
                  placeholder="أدخل الرمز السري للواجهة"
                  value={apiSecret}
                  onChange={(e) => setApiSecret(e.target.value)} />
              </div>
            </div>
            <button onClick={handleSaveSyncConfig} className="mt-5 w-full btn-primary bg-emerald-600 hover:bg-emerald-700">حفظ إعدادات المزامنة</button>
          </div>
        )}

        {/* Backup */}
        <div className="card p-5">
          <div className="flex items-center gap-2 mb-4">
            <span className="w-2 h-2 rounded-full bg-blue-500" />
            <span className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">النسخ الاحتياطي</span>
          </div>
          <p className="text-sm text-zinc-500 mb-4">
            تصدير كل البيانات (الفواتير، العملاء، المخزون، الأرصدة، الأسعار) إلى ملف JSON.
          </p>
          <div className="flex gap-3">
            <button onClick={downloadBackup} className="btn-primary flex-1">تصدير</button>
            <button onClick={handleImport} className="btn-secondary flex-1">استيراد</button>
          </div>
        </div>

        <div className="card p-5 text-center">
          <div className="text-xs text-zinc-500">Smart Retail OS v0.3.0</div>
        </div>

        {isAdmin && <AuditLog />}
      </main>
    </div>
  );
}

function AuditLog() {
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.getAuditLog(30).then((res) => {
      setLogs(res.data || []);
    }).catch(() => {}).finally(() => setLoading(false));
  }, []);

  const actions: Record<string, string> = {
    invoice_created: 'فاتورة جديدة', invoice_voided: 'إلغاء فاتورة',
    product_created: 'إضافة منتج', product_updated: 'تعديل منتج',
    product_deleted: 'حذف منتج', session_opened: 'فتح جلسة',
    session_closed: 'تقفيل يومية',
  };

  return (
    <div className="card p-5">
      <div className="flex items-center gap-2 mb-4">
        <span className="w-2 h-2 rounded-full bg-rose-500" />
        <span className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">سجل النشاطات</span>
      </div>
      {loading ? (
        <div className="text-center py-6 text-sm text-zinc-400">جاري التحميل...</div>
      ) : logs.length === 0 ? (
        <div className="text-center py-6 text-sm text-zinc-400">لا توجد نشاطات</div>
      ) : (
        <div className="space-y-1.5 max-h-80 overflow-y-auto text-xs">
          {logs.map((log: any) => (
            <div key={log.id || log.created_at} className="flex justify-between items-center p-2 rounded-lg hover:bg-zinc-50">
              <div className="flex items-center gap-2 min-w-0">
                <span className="font-medium text-zinc-700 shrink-0">{log.user}</span>
                <span className="text-zinc-400">{actions[log.action] || log.action}</span>
                {log.details && <span className="text-zinc-300 truncate">{log.details}</span>}
              </div>
              <span className="text-zinc-300 shrink-0">{new Date(log.created_at || log.date).toLocaleString('ar-EG')}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

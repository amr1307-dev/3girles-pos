import { useState, useEffect } from 'react';
import { useSessionStore } from '../stores/sessionStore';
import { useAuthStore } from '../stores/authStore';
import { api } from '../lib/api';
import { formatCurrency } from '../lib/currency';
import { Reports } from './Reports';

  const SYMBOLS: Record<string, string> = { EGP: 'ج.م', USD: '$', EUR: '€', GBP: '£' };
  const CURRENCIES = ['EGP', 'USD', 'EUR', 'GBP'] as const;

function LiveStats() {
  const [stats, setStats] = useState<any>(null);
  useEffect(() => {
    api.getDashboard().then(setStats).catch(() => {});
  }, []);
  if (!stats) return null;
  return (
    <div className="grid grid-cols-4 gap-3">
      <div className="card p-4 text-center">
        <div className="text-2xl font-bold text-zinc-900">{stats.todaySales?.count || 0}</div>
        <div className="text-xs text-zinc-500">فواتير اليوم</div>
      </div>
      <div className="card p-4 text-center">
        <div className="text-lg font-bold text-emerald-700">{formatCurrency(stats.todaySales?.total || 0, 'EGP')}</div>
        <div className="text-xs text-zinc-500">مبيعات</div>
      </div>
      <div className="card p-4 text-center">
        <div className="text-lg font-bold text-blue-700">{formatCurrency(stats.todaySales?.profit || 0, 'EGP')}</div>
        <div className="text-xs text-zinc-500">الربح</div>
      </div>
      <div className="card p-4 text-center">
        <div className="text-2xl font-bold text-amber-700">{stats.lowStock || 0}</div>
        <div className="text-xs text-zinc-500">مخزون منخفض</div>
      </div>
      {stats.topProducts?.length > 0 && (
        <div className="col-span-4 card p-4">
          <div className="text-xs font-semibold text-zinc-500 mb-2">الأكثر مبيعاً اليوم</div>
          <div className="flex flex-wrap gap-1.5">
            {stats.topProducts.map((p: any) => (
              <span key={p.name} className="text-xs bg-zinc-100 text-zinc-700 px-2 py-1 rounded-full">
                {p.name} ({p.qty})
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export function Dashboard({ onOpenPos, onOpenSettings, onOpenProducts, onOpenCategories, onOpenSuppliers, onOpenUsers, onLogout, updateInfo, onOpenUpdateModal }: {
  onOpenPos: () => void; onOpenSettings: () => void; onOpenProducts: () => void;
  onOpenCategories: () => void; onOpenSuppliers: () => void; onOpenUsers: () => void; onLogout: () => void;
  updateInfo?: any; onOpenUpdateModal?: () => void;
}) {
  const { isOpen, openingBalances } = useSessionStore();
  const prev = useSessionStore((s) => s.loadPreviousBalances)();
  const isAdmin = useAuthStore((s) => s.isAdmin)();
  const [showReports, setShowReports] = useState(false);
  const [dark, setDark] = useState(() => localStorage.getItem('sro_dark') === 'true');

  const toggleDark = () => {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle('dark', next);
    localStorage.setItem('sro_dark', String(next));
  };

  if (showReports) return <Reports onBack={() => setShowReports(false)} showProfit={isAdmin} />;

  return (
    <div className="min-h-screen" dir="rtl">
      <header className="bg-white border-b border-surface-border px-6 py-4 flex justify-between items-center">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-brand-600 text-white flex items-center justify-center text-sm font-bold">3G</div>
          <h1 className="text-lg font-bold text-zinc-900">3 Girles</h1>
        </div>
        <div className="flex items-center gap-2">
          {updateInfo && updateInfo.has_update && (
            <button
              onClick={onOpenUpdateModal}
              className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold px-3 py-1.5 rounded-xl shadow-xs animate-pulse flex items-center gap-1.5"
            >
              <span>🚀</span> تحديث جديد متاح ({updateInfo.latest_version})
            </button>
          )}

          <button onClick={toggleDark} className="btn-ghost text-sm px-2 py-1">
            {dark ? '☀️' : '🌙'}
          </button>
          <button onClick={() => { if (confirm('هل أنت متأكد من تسجيل الخروج؟')) onLogout(); }} className="btn-ghost text-sm">تسجيل خروج</button>
        </div>
      </header>

      <main className="max-w-3xl mx-auto p-6 space-y-6">
        {/* Previous closing */}
        <LiveStats />

        {prev && Object.keys(prev).length > 0 && (
          <div className="card p-5">
            <div className="flex items-center gap-2 mb-3">
              <span className="w-2 h-2 rounded-full bg-brand-500" />
              <span className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">آخر تقفيل</span>
            </div>
            <div className="flex gap-6">
              {CURRENCIES.filter(c => (prev[c] || 0) > 0).map((c) => (
                <div key={c}>
                  <div className="text-2xl font-bold text-zinc-900">{prev[c]?.toFixed(0)}</div>
                  <div className="text-xs text-zinc-500">{SYMBOLS[c]}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Main navigation */}
        <div className="grid grid-cols-2 gap-4">
          <ActionCard title={isOpen ? 'نقطة البيع' : 'فتح جلسة'}
            desc={isOpen ? 'دخول لواجهة البيع' : 'بدء يومية جديدة'} action="ادخل"
            color="brand" onClick={onOpenPos} />
          {isAdmin && <ActionCard title="التقارير"
            desc="المبيعات والأرباح والأرصدة" action="عرض"
            color="blue" onClick={() => setShowReports(true)} />}
          {!isAdmin && <ActionCard title="التقارير"
            desc="عرض المبيعات فقط" action="عرض"
            color="blue" onClick={() => setShowReports(true)} />}
          {isAdmin && <ActionCard title="الموردين والتجار"
            desc="كشوف الحسابات والمديونيات" action="إدارة"
            color="rose" onClick={onOpenSuppliers} />}
          {isAdmin && <ActionCard title="المنتجات"
            desc="المخزون والأسعار" action="إدارة"
            color="amber" onClick={onOpenProducts} />}
          {isAdmin && <ActionCard title="التصنيفات"
            desc="الأقسام والبراندات" action="تنظيم"
            color="blue" onClick={onOpenCategories} />}
          {isAdmin && <ActionCard title="الإعدادات"
            desc="أسعار الصرف والنسخ الاحتياطي" action="تعديل"
            color="zinc" onClick={onOpenSettings} />}
          {isAdmin && <ActionCard title="المستخدمين"
            desc="الكاشير والصلاحيات" action="إدارة"
            color="brand" onClick={onOpenUsers} />}
        </div>

        {/* Active session */}
        {isOpen && (
          <div className="card p-5">
            <div className="flex items-center gap-2 mb-4">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">الجلسة الحالية</span>
            </div>
            <div className="grid grid-cols-4 gap-4">
              {CURRENCIES.map((c) => {
                const v = (openingBalances as any)[c] || 0;
                return v > 0 ? (
                  <div key={c} className="text-center">
                    <div className="text-lg font-bold text-emerald-700">{v.toFixed(0)}</div>
                    <div className="text-xs text-zinc-500">{SYMBOLS[c]} افتتاحي</div>
                  </div>
                ) : null;
              })}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

function ActionCard({ title, desc, action, color, onClick }: {
  title: string; desc: string; action: string; color: string; onClick: () => void;
}) {
  const colors: Record<string, { bg: string }> = {
    brand: { bg: 'bg-brand-600' }, blue: { bg: 'bg-blue-600' },
    amber: { bg: 'bg-amber-600' }, zinc: { bg: 'bg-zinc-600' },
    rose: { bg: 'bg-rose-600' },
  };
  const s = colors[color];
  return (
    <button onClick={onClick}
      className="card p-5 text-right flex flex-col justify-between min-h-[120px] group
        hover:shadow-elevated hover:-translate-y-0.5 transition-all duration-150 cursor-pointer">
      <div>
        <h3 className="text-lg font-bold text-zinc-900 mb-0.5">{title}</h3>
        <p className="text-sm text-zinc-500">{desc}</p>
      </div>
      <div className={`self-start mt-3 ${s.bg} text-white px-4 py-1.5 rounded-full text-xs font-medium
                      group-hover:scale-105 transition-transform duration-150`}>
        {action}
      </div>
    </button>
  );
}

import { useState, useEffect } from 'react';
import { useInvoiceStore } from '../stores/invoiceStore';
import { formatCurrency } from '../lib/currency';
import { useSessionStore } from '../stores/sessionStore';
import { api } from '../lib/api';
import { RefundModal } from './RefundModal';
import { DayEndReport } from './DayEndReport';
import type { SavedInvoice } from '../stores/invoiceStore';

export function Reports({ onBack, showProfit = true }: { onBack: () => void; showProfit?: boolean }) {
  const loadInvoices = useInvoiceStore((s) => s.loadInvoices);
  const prevBalances = useSessionStore((s) => s.loadPreviousBalances)();
  const [invoices, setInvoices] = useState<any[]>([]);
  const [refundInv, setRefundInv] = useState<SavedInvoice | null>(null);
  const today = new Date().toISOString().slice(0, 10);
  const [dateFrom, setDateFrom] = useState(today);
  const [dateTo, setDateTo] = useState(today);

  useEffect(() => {
    setInvoices(loadInvoices());
  }, []);

  const filteredInvoices = invoices.filter((i) => {
    const d = i.date?.slice(0, 10);
    if (d < dateFrom || d > dateTo) return false;
    if (sellerFilter && i.seller !== sellerFilter) return false;
    return true;
  });
  const totalToday = filteredInvoices.reduce((s, i) => s + (i.total || 0), 0);
  const profitToday = filteredInvoices.reduce((s, i) => s + (i.profit || 0), 0);
  const grandTotal = invoices.reduce((s, i) => s + (i.total || 0), 0);
  const grandProfit = invoices.reduce((s, i) => s + (i.profit || 0), 0);

  const groupedCurrencies: Record<string, number> = {};
  for (const inv of filteredInvoices) {
    for (const p of inv.payments || []) {
      const key = p.currency || 'EGP';
      groupedCurrencies[key] = (groupedCurrencies[key] || 0) + (p.amount || 0);
    }
  }

  const [sellerFilter, setSellerFilter] = useState('');
  const sellers = [...new Set(invoices.map((i) => i.seller).filter(Boolean))] as string[];
  const [productView, setProductView] = useState(false);
  const [showDayEnd, setShowDayEnd] = useState(false);
  // Build day-end report data from all invoices (not filtered)
  const allInvoices = invoices;
  const todaySales = allInvoices.reduce((s, i) => s + (i.total || 0), 0);
  const todayProfit = allInvoices.reduce((s, i) => s + (i.profit || 0), 0);
  const dayEndPayments: Record<string, number> = {};
  for (const inv of allInvoices) {
    for (const p of inv.payments || []) {
      dayEndPayments[p.currency] = (dayEndPayments[p.currency] || 0) + (p.amount || 0);
    }
  }
  const dayEndProducts: Record<string, { qty: number; total: number }> = {};
  for (const inv of allInvoices) {
    for (const item of inv.items || []) {
      const name = item.product?.item_name || '—';
      if (!dayEndProducts[name]) dayEndProducts[name] = { qty: 0, total: 0 };
      dayEndProducts[name].qty += item.quantity;
      dayEndProducts[name].total += item.selling_price * item.quantity;
    }
  }
  const topProducts = Object.entries(dayEndProducts)
    .sort(([, a], [, b]) => b.total - a.total)
    .slice(0, 5)
    .map(([name, data]) => ({ name, ...data }));
  const prevBal = (prevBalances as any);
  const openingEGP = prevBal.EGP || 0;

  const exportCSV = () => {
    const rows = invoices.map((inv) => [
      new Date(inv.date).toLocaleString('ar-EG'),
      inv.customerName || '',
      inv.seller || '',
      inv.items?.map((it: any) => it.product?.item_name).join(' / ') || '',
      inv.total?.toFixed(2) || '0',
      inv.profit?.toFixed(2) || '0',
      inv.discount?.toFixed(2) || '0',
    ]);
    const header = 'التاريخ,العميل,البائع,المنتجات,الإجمالي,الربح,الخصم\n';
    const bom = '\uFEFF';
    const blob = new Blob([bom + header + rows.map((r) => r.join(',')).join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = `report-${today}.csv`; a.click();
    URL.revokeObjectURL(url);
  };

  // If day-end report is showing, render it instead
  if (showDayEnd) {
    return (
      <DayEndReport
        data={{
          date: new Date().toLocaleDateString('ar-EG'),
          sales: todaySales,
          profit: todayProfit,
          invoiceCount: allInvoices.length,
          expenses: 0,
          withdrawals: 0,
          expectedClosing: openingEGP + todaySales,
          openingEGP,
          paymentsByCurrency: dayEndPayments,
          topProducts,
        }}
        onClose={() => setShowDayEnd(false)}
        onPrint={() => window.print()}
      />
    );
  }

  return (
    <div className="min-h-screen" dir="rtl">
      <header className="bg-white border-b border-surface-border px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button onClick={onBack} className="btn-ghost text-sm px-3 py-1.5">← الرئيسية</button>
          <div className="w-8 h-8 rounded-lg bg-brand-600 text-white flex items-center justify-center text-xs font-bold">3G</div>
          <h1 className="font-bold text-zinc-900">التقارير</h1>
        </div>
        {invoices.length > 0 && (
          <>
            <button onClick={() => setProductView(!productView)} className="btn-ghost text-xs px-3 py-1.5">
            {productView ? 'عرض الفواتير' : 'عرض المنتجات'}
          </button>
          <button onClick={() => setShowDayEnd(true)} className="btn-primary text-xs px-3 py-1.5">
            تقرير نهاية اليوم
          </button>
          <button onClick={exportCSV} className="btn-secondary text-xs px-3 py-1.5">
            تصدير CSV
          </button>
          </>
        )}
      </header>

      <main className="max-w-4xl mx-auto p-6 space-y-5">
        {/* Date filter */}
        <div className="card p-4">
          <div className="flex items-center gap-3">
            <span className="text-xs font-semibold text-zinc-500">من</span>
            <input type="date" value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="input-sm flex-1" />
            <span className="text-xs font-semibold text-zinc-500">إلى</span>
            <input type="date" value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="input-sm flex-1" />
            {sellers.length > 1 && (
              <select value={sellerFilter} onChange={(e) => setSellerFilter(e.target.value)}
                className="input-sm flex-1">
                <option value="">كل البائعين</option>
                {sellers.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            )}
          </div>
        </div>

        {/* Summary */}
        <div className="card p-5">
          <div className="flex items-center gap-2 mb-4">
            <span className="w-2 h-2 rounded-full bg-brand-500" />
            <span className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">ملخص ({dateFrom} إلى {dateTo})</span>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
            <div className="stat-card text-center">
              <div className="text-2xl font-bold text-brand-700">{filteredInvoices.length}</div>
              <div className="text-xs text-zinc-500 mt-0.5">عدد الفواتير</div>
            </div>
            <div className="stat-card text-center">
              <div className="text-2xl font-bold text-zinc-900">{totalToday.toFixed(0)}</div>
              <div className="text-xs text-zinc-500 mt-0.5">المبيعات</div>
            </div>
            {showProfit && (
            <div className="stat-card text-center">
              <div className="text-2xl font-bold text-emerald-700">{profitToday.toFixed(0)}</div>
              <div className="text-xs text-zinc-500 mt-0.5">الربح</div>
            </div>
            )}
            {Object.entries(groupedCurrencies).slice(0, 2).map(([cur, amt]) => (
              <div key={cur} className="stat-card text-center">
                <div className="text-2xl font-bold text-amber-700">{amt.toFixed(0)}</div>
                <div className="text-xs text-zinc-500 mt-0.5">{cur}</div>
              </div>
            ))}
          </div>
          {/* Per-seller breakdown */}
          {sellers.length > 1 && (
            <div className="mt-4 pt-3 border-t border-surface-border grid grid-cols-2 md:grid-cols-4 gap-2">
              {sellers.map((s) => {
                const sInvs = filteredInvoices.filter((i) => i.seller === s);
                const sTotal = sInvs.reduce((sum, i) => sum + (i.total || 0), 0);
                return (
                  <div key={s} className="bg-zinc-50 rounded-xl p-3 text-center">
                    <div className="font-bold text-sm text-zinc-900">{s}</div>
                    <div className="text-xs text-zinc-500">{sInvs.length} فاتورة</div>
                    <div className="text-sm font-bold text-brand-700 mt-0.5">{sTotal.toFixed(0)} ج.م</div>
                  </div>
                );
              })}
            </div>
          )}
          {Object.keys(prevBalances).length > 0 && (
            <div className="mt-4 pt-3 border-t border-surface-border text-xs text-zinc-500">
              <span className="font-semibold">آخر تقفيل: </span>
              {Object.entries(prevBalances).filter(([_, v]) => (v || 0) > 0).map(([c, v]) => (
                <span key={c} className="mr-3">{c}: {v}</span>
              ))}
            </div>
          )}
        </div>

        {/* Product report */}
        {productView ? (
          <ProductReport invoices={filteredInvoices} showProfit={showProfit} />
        ) : (
        <>
        <div className="card p-5">
          <div className="flex items-center gap-2 mb-4">
            <span className="w-2 h-2 rounded-full bg-blue-500" />
            <span className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">فواتير اليوم</span>
            {filteredInvoices.length > 0 && showProfit && (
              <span className="text-xs text-zinc-400">(الربح: {formatCurrency(profitToday, 'EGP')})</span>
            )}
          </div>
          {filteredInvoices.length === 0 ? (
            <div className="text-center py-8">
              <div className="text-zinc-200 text-3xl mb-2">📄</div>
              <p className="text-zinc-400 text-sm">لا توجد مبيعات اليوم</p>
            </div>
          ) : (
            <div className="space-y-2">
              {filteredInvoices.slice().reverse().map((inv) => {
                const invProfit = inv.items?.reduce((s: number, i: any) =>
                  s + (i.selling_price - i.cost_price) * i.quantity, 0) || 0;
                return (
                  <div key={inv.id} className={`p-3 rounded-xl text-sm ${inv.status === 'returned' ? 'bg-rose-50' : 'bg-zinc-50'}`}>
                    <div className="flex justify-between items-center mb-1">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-zinc-900">
                          {new Date(inv.date).toLocaleTimeString('ar-EG')}
                        </span>
                        {inv.customerName && (
                          <span className="text-[10px] bg-blue-50 text-blue-600 px-2 py-0.5 rounded-full">
                            {inv.customerName}
                          </span>
                        )}
                        {inv.seller && (
                          <span className="text-[10px] bg-zinc-100 text-zinc-500 px-2 py-0.5 rounded-full">
                            {inv.seller}
                          </span>
                        )}
                        {inv.status === 'returned' && (
                          <span className="text-[10px] bg-rose-50 text-rose-600 px-2 py-0.5 rounded-full">مرتجعة</span>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        {showProfit && inv.status !== 'returned' && (
                        <span className="text-[11px] text-emerald-600 font-medium">
                          +{formatCurrency(invProfit, 'EGP')}
                        </span>
                        )}
                        <span className={`font-bold ${inv.status === 'returned' ? 'text-rose-500 line-through' : 'text-zinc-900'}`}>
                          {formatCurrency(inv.total, 'EGP')}
                        </span>
                        {inv.status !== 'returned' && showProfit && (
                          <button onClick={() => setRefundInv(inv)}
                            className="text-[10px] text-rose-500 hover:text-rose-700 px-1.5 py-0.5 rounded hover:bg-rose-50 transition-colors">
                            إرجاع
                          </button>
                        )}
                        {inv.status !== 'returned' && (
                          <button onClick={() => api.printReceipt(inv.id).catch(() => window.print())}
                            className="text-[10px] text-zinc-400 hover:text-zinc-700 px-1.5 py-0.5 rounded hover:bg-zinc-100 transition-colors">
                            🖨️
                          </button>
                        )}
                      </div>
                    </div>
                    <div className="text-zinc-400 text-xs truncate">
                      {inv.items?.map((it: any) => it.product?.item_name).join('، ') || '—'}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Grand total */}
        {invoices.length > 0 && (
          <div className="card p-5 text-center">
            <div className="text-sm text-zinc-500">إجمالي كل الفواتير ({invoices.length})</div>
            <div className="text-xl font-bold text-zinc-900 mt-1">{formatCurrency(grandTotal, 'EGP')}</div>
            {showProfit && <div className="text-sm text-emerald-600 font-medium">الربح الإجمالي: {formatCurrency(grandProfit, 'EGP')}</div>}
          </div>
        )}
        </>
      )}
      </main>

      {refundInv && <RefundModal invoice={refundInv} onClose={() => setRefundInv(null)} />}
    </div>
  );
}

function ProductReport({ invoices, showProfit }: { invoices: any[]; showProfit: boolean }) {
  const agg: Record<string, { qty: number; total: number; profit: number }> = {};
  for (const inv of invoices) {
    for (const item of inv.items || []) {
      const name = item.product?.item_name || '—';
      if (!agg[name]) agg[name] = { qty: 0, total: 0, profit: 0 };
      agg[name].qty += item.quantity;
      agg[name].total += item.selling_price * item.quantity;
      agg[name].profit += (item.selling_price - item.cost_price) * item.quantity;
    }
  }
  const sorted = Object.entries(agg).sort(([, a], [, b]) => b.qty - a.qty);
  const grandTotal = sorted.reduce((s, [, v]) => s + v.total, 0);
  const grandQty = sorted.reduce((s, [, v]) => s + v.qty, 0);

  return (
    <div className="card p-5">
      <div className="flex items-center gap-2 mb-4">
        <span className="w-2 h-2 rounded-full bg-amber-500" />
        <span className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">تقرير الأصناف</span>
        <span className="text-xs text-zinc-400">({grandQty} قطعة — {formatCurrency(grandTotal, 'EGP')})</span>
      </div>
      {sorted.length === 0 ? (
        <div className="text-center py-8 text-zinc-400 text-sm">لا توجد مبيعات</div>
      ) : (
        <div className="space-y-1">
          {sorted.map(([name, data]) => (
            <div key={name} className="flex justify-between items-center p-2 rounded-lg hover:bg-zinc-50 transition-colors">
              <span className="text-sm text-zinc-900 truncate ml-2">{name}</span>
              <div className="flex items-center gap-3 shrink-0">
                <span className="text-xs text-zinc-400">{data.qty}</span>
                <span className="text-sm font-bold text-zinc-700 w-16 text-left">{formatCurrency(data.total, 'EGP')}</span>
                {showProfit && (
                  <span className="text-xs text-emerald-600 font-medium w-12 text-left">{formatCurrency(data.profit, 'EGP')}</span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

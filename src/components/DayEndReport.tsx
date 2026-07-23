import { formatCurrency } from '../lib/currency';
import { printHtmlContent } from '../lib/print';

const CURRENCIES = ['EGP', 'USD', 'EUR', 'GBP'] as const;

export function DayEndReport({ data, onClose, onPrint }: {
  data: {
    date: string;
    sales: number;
    profit: number;
    invoiceCount: number;
    expenses: number;
    withdrawals: number;
    expectedClosing: number;
    openingEGP: number;
    paymentsByCurrency: Record<string, number>;
    topProducts: { name: string; qty: number; total: number }[];
    declaredBalances?: Record<string, number>;
    expectedBalances?: Record<string, number>;
  };
  onClose: () => void;
  onPrint: () => void;
}) {
  const handlePrint = () => {
    const el = document.getElementById('day-end-report-content');
    if (el) {
      printHtmlContent(`تقرير نهاية الوردية — ${data.date}`, el.innerHTML);
    } else {
      onPrint();
    }
  };

  return (
    <div className="print-area fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4" dir="rtl">
      <div className="card p-6 w-[360px] shadow-modal max-h-[90vh] overflow-y-auto bg-white rounded-2xl border border-zinc-150">
        <div id="day-end-report-content">
          {/* Header */}
          <div className="text-center mb-4">
          <div className="w-10 h-10 rounded-xl bg-zinc-900 text-white flex items-center justify-center text-sm font-bold mx-auto mb-2">3G</div>
          <h2 className="text-lg font-bold text-zinc-950">3 Girls</h2>
          <p className="text-xs text-zinc-400 font-mono">تقرير نهاية الوردية — {data.date}</p>
        </div>

        <hr className="border-dashed border-zinc-200 mb-4" />

        {/* Summary */}
        <div className="space-y-2 text-sm mb-4">
          <div className="flex justify-between">
            <span className="text-zinc-500">الرصيد الافتتاحي</span>
            <span className="font-bold text-zinc-900">{formatCurrency(data.openingEGP, 'EGP')}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-zinc-500">إجمالي المبيعات</span>
            <span className="font-bold text-emerald-700">{formatCurrency(data.sales, 'EGP')}</span>
          </div>
          {data.profit >= 0 && (
            <div className="flex justify-between">
              <span className="text-zinc-500">صافي الأرباح</span>
              <span className="font-bold text-emerald-600">{formatCurrency(data.profit, 'EGP')}</span>
            </div>
          )}
          <div className="flex justify-between">
            <span className="text-zinc-500">عدد فواتير الوردية</span>
            <span className="font-bold text-zinc-900">{data.invoiceCount}</span>
          </div>
          <div className="flex justify-between text-rose-600">
            <span className="text-zinc-500">المصروفات اليومية</span>
            <span className="font-bold">-{formatCurrency(data.expenses, 'EGP')}</span>
          </div>
          <div className="flex justify-between text-rose-600">
            <span className="text-zinc-500">المسحوبات الشخصية</span>
            <span className="font-bold">-{formatCurrency(data.withdrawals, 'EGP')}</span>
          </div>
        </div>

        {/* Discrepancy Matching Table */}
        {data.expectedBalances && data.declaredBalances && (
          <>
            <hr className="border-dashed border-zinc-200 my-3" />
            <div className="text-xs text-zinc-400 mb-2">مطابقة العملات والعهدة النقدية</div>
            <table className="w-full text-xs text-right border-collapse mb-4 font-mono">
              <thead>
                <tr className="border-b border-zinc-200 text-zinc-400">
                  <th className="pb-1">العملة</th>
                  <th className="pb-1 text-left">المتوقع</th>
                  <th className="pb-1 text-left font-bold text-zinc-900">الفعلي</th>
                  <th className="pb-1 text-left">الفرق</th>
                </tr>
              </thead>
              <tbody>
                {CURRENCIES.map((cur) => {
                  const exp = data.expectedBalances![cur] || 0;
                  const dec = data.declaredBalances![cur] || 0;
                  const diff = dec - exp;
                  return (
                    <tr key={cur} className="border-b border-zinc-100 last:border-0">
                      <td className="py-1.5 font-medium">{cur}</td>
                      <td className="py-1.5 text-left text-zinc-500">{exp.toFixed(2)}</td>
                      <td className="py-1.5 text-left font-bold text-zinc-900">{dec.toFixed(2)}</td>
                      <td className={`py-1.5 text-left font-semibold ${
                        diff === 0 ? 'text-emerald-600' : diff > 0 ? 'text-emerald-600' : 'text-rose-600'
                      }`}>
                        {diff === 0 ? '✓' : (diff > 0 ? `+${diff.toFixed(2)}` : diff.toFixed(2))}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </>
        )}

        {/* Payments breakdown */}
        {Object.keys(data.paymentsByCurrency).length > 0 && (
          <>
            <hr className="border-dashed border-zinc-200 mb-3" />
            <div className="text-xs text-zinc-400 mb-2">المدفوعات حسب العملة</div>
            {Object.entries(data.paymentsByCurrency).map(([cur, amt]) => (
              <div key={cur} className="flex justify-between text-sm font-mono">
                <span>{cur}</span>
                <span className="font-medium text-zinc-900">{amt.toFixed(2)}</span>
              </div>
            ))}
          </>
        )}

        {/* Top products */}
        {data.topProducts.length > 0 && (
          <>
            <hr className="border-dashed border-zinc-200 my-3" />
            <div className="text-xs text-zinc-400 mb-2">الأصناف الأكثر مبيعاً</div>
            {data.topProducts.map((p, i) => (
              <div key={i} className="flex justify-between text-sm font-mono">
                <span className="truncate ml-2 text-zinc-700">{p.name}</span>
                <span className="font-medium shrink-0 text-zinc-950">{p.qty} × {formatCurrency(p.total / p.qty, 'EGP')}</span>
              </div>
            ))}
          </>
        )}

        <hr className="border-dashed border-zinc-200 my-4" />
        <p className="text-xs text-zinc-400 text-center mb-4">شكراً لثقتكم — 3 Girls POS</p>
        </div>

        {/* Actions */}
        <div className="flex gap-2 print:hidden">
          <button onClick={handlePrint} className="btn-primary flex-1 text-sm bg-zinc-950 hover:bg-zinc-900 text-white rounded-xl">طباعة</button>
          <button onClick={onClose} className="btn-secondary flex-1 text-sm rounded-xl">إغلاق</button>
        </div>
      </div>
    </div>
  );
}

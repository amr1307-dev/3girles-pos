import { useState, useEffect } from 'react';
import { useSessionStore } from '../stores/sessionStore';
import { useInvoiceStore } from '../stores/invoiceStore';
import { DayEndReport } from './DayEndReport';

const CURRENCIES = ['EGP', 'USD', 'EUR', 'GBP'] as const;
const SYMBOLS: Record<string, string> = { EGP: 'ج.م', USD: '$', EUR: '€', GBP: '£' };
const EXPENSE_CATEGORIES = ['إيجار', 'رواتب', 'مشتريات', 'مصاريف تشغيل', 'أخرى'];

export function CloseSession({ onClose }: { onClose: () => void }) {
  const { sessionId, openingBalances, closeSession } = useSessionStore();
  const [expenseItems, setExpenseItems] = useState<{cat: string; amt: string}[]>(
    EXPENSE_CATEGORIES.map((c) => ({ cat: c, amt: '0' }))
  );
  const [withdrawals, setWithdrawals] = useState('0');
  const [balances, setBalances] = useState<Record<string, string>>({});
  const [showReport, setShowReport] = useState(false);

  const open = (openingBalances as any);
  
  // Load session invoices
  const invoices = useInvoiceStore.getState().loadInvoices();
  const sessionInvoices = invoices.filter((i) => i.sessionId === sessionId);
  
  const sales = sessionInvoices.reduce((s, i) => s + (i.total || 0), 0);
  const exp = expenseItems.reduce((s, e) => s + (parseFloat(e.amt) || 0), 0);
  const withdr = parseFloat(withdrawals) || 0;

  // Calculate payments in EGP, USD, EUR, GBP
  const paymentsByCurrency: Record<string, number> = { EGP: 0, USD: 0, EUR: 0, GBP: 0 };
  for (const inv of sessionInvoices) {
    for (const p of inv.payments || []) {
      paymentsByCurrency[p.currency] = (paymentsByCurrency[p.currency] || 0) + (p.amount || 0);
    }
  }

  const getExpected = (c: string) => {
    const o = open[c] || 0;
    const p = paymentsByCurrency[c] || 0;
    if (c === 'EGP') return Math.max(0, o + p - exp - withdr);
    return o + p;
  };

  useEffect(() => {
    const est: Record<string, string> = {};
    for (const c of CURRENCIES) {
      est[c] = getExpected(c).toFixed(2);
    }
    setBalances(est);
  }, [expenseItems, withdrawals]);

  const handleClose = () => {
    const parsed: Record<string, number> = {};
    for (const c of CURRENCIES) parsed[c] = parseFloat(balances[c]) || 0;
    closeSession(parsed);
    setShowReport(true);
  };

  // Build day-end report top products
  const productSales: Record<string, { qty: number; total: number }> = {};
  for (const inv of sessionInvoices) {
    for (const item of inv.items || []) {
      const name = item.product?.item_name || '—';
      if (!productSales[name]) productSales[name] = { qty: 0, total: 0 };
      productSales[name].qty += item.quantity;
      productSales[name].total += item.selling_price * item.quantity;
    }
  }
  const topProducts = Object.entries(productSales)
    .sort(([, a], [, b]) => b.total - a.total)
    .slice(0, 5)
    .map(([name, data]) => ({ name, ...data }));

  if (showReport) {
    return (
      <DayEndReport
        data={{
          date: new Date().toLocaleDateString('ar-EG'),
          sales,
          profit: sessionInvoices.reduce((s, i) => s + (i.profit || 0), 0),
          invoiceCount: sessionInvoices.length,
          expenses: exp,
          withdrawals: withdr,
          expectedClosing: getExpected('EGP'),
          openingEGP: open.EGP || 0,
          paymentsByCurrency,
          topProducts,
          declaredBalances: {
            EGP: parseFloat(balances.EGP || '0') || 0,
            USD: parseFloat(balances.USD || '0') || 0,
            EUR: parseFloat(balances.EUR || '0') || 0,
            GBP: parseFloat(balances.GBP || '0') || 0,
          },
          expectedBalances: {
            EGP: getExpected('EGP'),
            USD: getExpected('USD'),
            EUR: getExpected('EUR'),
            GBP: getExpected('GBP'),
          }
        }}
        onClose={onClose}
        onPrint={() => window.print()}
      />
    );
  }

  return (
    <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4" dir="rtl">
      <div className="card p-6 w-full max-w-sm shadow-modal max-h-[90vh] overflow-y-auto">
        <h2 className="text-lg font-bold text-zinc-900 mb-5">تقفيل الوردية الحالية</h2>

        <div className="bg-zinc-50 rounded-xl p-4 space-y-2 mb-5 text-sm">
          <div className="flex justify-between">
            <span className="text-zinc-500">الرصيد الافتتاحي (ج.م)</span>
            <span className="font-bold text-zinc-900">{(open.EGP||0).toFixed(0)} ج.م</span>
          </div>
          <div className="flex justify-between text-emerald-700">
            <span>+ مقبوضات مبيعات اليوم (ج.م)</span>
            <span className="font-bold">{(paymentsByCurrency.EGP || 0).toFixed(0)} ج.م</span>
          </div>

          <div className="pt-2 border-t border-surface-border space-y-1.5">
            <span className="text-xs text-rose-600 font-semibold">- المصروفات (ج.م)</span>
            {expenseItems.map((item, i) => (
              <div key={item.cat} className="flex items-center gap-1">
                <span className="text-[10px] text-zinc-400 w-16 shrink-0">{item.cat}</span>
                <input type="number" value={item.amt}
                  onChange={(e) => {
                    const next = [...expenseItems];
                    next[i] = { ...next[i], amt: e.target.value };
                    setExpenseItems(next);
                  }}
                  className="input-sm flex-1 text-rose-600" min="0" step="1" />
              </div>
            ))}
          </div>
          <div className="flex justify-between items-center">
            <span className="text-rose-600">- مسحوبات (ج.م)</span>
            <input type="number" value={withdrawals}
              onChange={(e) => setWithdrawals(e.target.value)}
              className="input-sm w-24 text-rose-600" min="0" step="1" />
          </div>

          <div className="pt-2 border-t border-surface-border">
            <div className="flex justify-between font-bold text-base">
              <span>المتوقع بالخزنة (ج.م)</span>
              <span className={getExpected('EGP') > 0 ? 'text-emerald-700' : 'text-rose-600'}>
                {getExpected('EGP').toFixed(0)} ج.م
              </span>
            </div>
          </div>
        </div>

        <div className="mb-4">
          <div className="text-xs font-semibold text-zinc-500 mb-3">مطابقة الأرصدة والعملات الفعلية</div>
          {CURRENCIES.map((c) => {
            const expVal = getExpected(c);
            const actVal = parseFloat(balances[c] || '0') || 0;
            const diff = actVal - expVal;
            
            return (
              <div key={c} className="mb-3 border-b border-zinc-50 pb-2 last:border-0 last:pb-0">
                <div className="flex items-center justify-between gap-3">
                  <div className="w-11 h-11 rounded-xl bg-zinc-100 flex items-center justify-center shrink-0">
                    <span className="font-bold text-zinc-700">{SYMBOLS[c]}</span>
                  </div>
                  <div className="flex-1">
                    <div className="text-[10px] text-zinc-400 mb-0.5 flex justify-between">
                      <span>المتوقع: {expVal.toFixed(2)}</span>
                      {diff === 0 ? (
                        <span className="text-emerald-600">متطابق</span>
                      ) : diff > 0 ? (
                        <span className="text-emerald-600 font-bold">زيادة: +{diff.toFixed(2)}</span>
                      ) : (
                        <span className="text-rose-600 font-bold">عجز: {diff.toFixed(2)}</span>
                      )}
                    </div>
                    <input type="number" value={balances[c] || ''}
                      onChange={(e) => setBalances({ ...balances, [c]: e.target.value })}
                      className="input-field py-1 h-9 text-sm" step="0.01" />
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="flex gap-2 mt-5">
          <button onClick={handleClose} className="btn-danger flex-1">تأكيد التقفيل</button>
          <button onClick={onClose} className="btn-secondary flex-1">إلغاء</button>
        </div>
      </div>
    </div>
  );
}

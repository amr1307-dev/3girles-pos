import { useState } from 'react';
import { useCartStore } from '../stores/cartStore';
import { CURRENCIES, formatCurrency, getExchangeRate } from '../lib/currency';
import type { CurrencyCode, PaymentMethod } from '../types';

export function PaymentPanel({ onClose, onComplete, customerName, onCustomerNameChange }: {
  onClose: () => void; onComplete: () => void;
  customerName?: string; onCustomerNameChange?: (n: string) => void;
}) {
  const { totalEGP, addPayment, payments } = useCartStore();
  const [method, setMethod] = useState<PaymentMethod>('cash');
  const [currency, setCurrency] = useState<CurrencyCode>('EGP');
  const [amount, setAmount] = useState('');

  const total = totalEGP();
  const rate = getExchangeRate('EGP', currency);

  const handlePay = () => {
    const numAmount = Number(amount);
    if (numAmount <= 0) return;
    addPayment({
      method,
      amount: numAmount,
      currency,
      exchange_rate: rate,
      amount_egp: numAmount * rate,
    });
    setAmount('');
  };

  const totalPaid = payments.reduce((s, p) => s + p.amount_egp, 0);
  const remaining = total - totalPaid;

  const handleComplete = () => {
    if (remaining > 0) {
      alert('لم يتم سداد كامل قيمة الفاتورة بعد.');
      return;
    }
    
    if (remaining < 0) {
      const changeDue = Math.abs(remaining);
      if (confirm(`العملية مكتملة ولديك فائض.\nبرجاء إرجاع الباقي للعميل: ${formatCurrency(changeDue, 'EGP')}\nهل تريد تأكيد إتمام الفاتورة؟`)) {
        onComplete();
      }
    } else {
      if (confirm('هل تريد تأكيد إتمام هذه الفاتورة وطباعة الإيصال؟')) {
        onComplete();
      }
    }
  };

  return (
    <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4" dir="rtl">
      <div className="card p-6 w-full max-w-md shadow-modal animate-in fade-in slide-in-from-bottom-4 duration-200">
        <h2 className="text-lg font-bold text-zinc-900 mb-5">الدفع</h2>

        {/* Customer */}
        <div className="mb-4">
          <label className="block text-sm font-medium text-zinc-700 mb-1">العميل</label>
          <input type="text" className="input-field" placeholder="اسم العميل (اختياري)"
            value={customerName || ''}
            onChange={(e) => onCustomerNameChange?.(e.target.value)} />
        </div>

        {/* Totals */}
        <div className="bg-zinc-50 rounded-xl p-4 space-y-2 mb-5">
          <div className="flex justify-between text-sm">
            <span className="text-zinc-500">المطلوب</span>
            <span className="font-bold text-zinc-900">{formatCurrency(total, 'EGP')}</span>
          </div>
          {totalPaid > 0 && (
            <div className="flex justify-between text-sm">
              <span className="text-zinc-500">المدفوع</span>
              <span className="font-medium text-emerald-700">{formatCurrency(totalPaid, 'EGP')}</span>
            </div>
          )}
          {remaining > 0 ? (
            <div className="flex justify-between text-sm pt-2 border-t border-surface-border">
              <span className="text-rose-600">المتبقي</span>
              <span className="font-bold text-rose-600">{formatCurrency(remaining, 'EGP')}</span>
            </div>
          ) : totalPaid > 0 ? (
            <div className="flex justify-between text-sm pt-2 border-t border-surface-border">
              <span className="text-emerald-600">الباقي (برجاء إرجاعه للعميل)</span>
              <span className="font-bold text-emerald-600">{formatCurrency(Math.abs(remaining), 'EGP')}</span>
            </div>
          ) : null}
        </div>

        {/* Payment form */}
        <div className="space-y-3">
          <div>
            <label className="block text-sm font-medium text-zinc-700 mb-1">طريقة الدفع</label>
            <select className="select-field" value={method}
              onChange={(e) => setMethod(e.target.value as PaymentMethod)}>
              <option value="cash">نقدي</option>
              <option value="card">بطاقة</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-zinc-700 mb-1">العملة</label>
            <select className="select-field" value={currency}
              onChange={(e) => setCurrency(e.target.value as CurrencyCode)}>
              {CURRENCIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-zinc-700 mb-1">المبلغ</label>
            <input type="number" className="input-field"
              value={amount} onChange={(e) => setAmount(e.target.value)}
              placeholder={currency === 'EGP' ? String(remaining) : ''} />
          </div>
          <button onClick={handlePay} className="btn-secondary w-full">
            إضافة دفعة {currency !== 'EGP' && `(${currency})`}
          </button>
        </div>

        {/* Payments list */}
        {payments.length > 0 && (
          <div className="mt-4 pt-4 border-t border-surface-border space-y-1.5">
            {payments.map((p, i) => (
              <div key={i} className="flex justify-between text-sm text-zinc-600">
                <span>{p.method === 'cash' ? 'نقدي' : 'بطاقة'} ({p.currency})</span>
                <span>{formatCurrency(p.amount, p.currency)}</span>
              </div>
            ))}
          </div>
        )}

        {/* Actions */}
        <div className="flex gap-2 mt-5">
          <button onClick={handleComplete} disabled={remaining > 0}
            className="btn-primary flex-1 disabled:opacity-40">
            تأكيد وإتمام
          </button>
          <button onClick={onClose} className="btn-secondary flex-1">
            إلغاء
          </button>
        </div>
      </div>
    </div>
  );
}

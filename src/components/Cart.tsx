import { useState, useRef } from 'react';
import { useCartStore } from '../stores/cartStore';
import { useProductStore } from '../stores/productStore';
import { formatCurrency } from '../lib/currency';

export function Cart({ onCheckout }: { onCheckout: () => void }) {
  const { items, totalEGP, removeItem, updateQuantity, addItem, discountAmount, setDiscount } = useCartStore();
  const [barcode, setBarcode] = useState('');
  const [showDiscount, setShowDiscount] = useState(false);
  const [discountType, setDiscountType] = useState<'percent' | 'fixed'>('percent');
  const [discountInput, setDiscountInput] = useState('');
  const barcodeRef = useRef<HTMLInputElement>(null);
  const products = useProductStore((s) => s.products);

  const handleBarcode = () => {
    const code = barcode.trim();
    if (!code) return;
    const found = products.find((p) => p.barcode === code || p.name === code);
    if (found) {
      addItem({
        id: crypto.randomUUID(), product: found, quantity: 1,
        cost_price: found.cost_price || 0, selling_price: found.standard_rate || 0,
        currency: 'EGP', exchange_rate: 1,
      });
      setBarcode('');
    }
  };

  const applyDiscount = () => {
    const val = parseFloat(discountInput) || 0;
    if (discountType === 'percent') {
      const subtotal = items.reduce((s, i) => s + i.selling_price * i.quantity, 0);
      setDiscount(Math.min(subtotal, (subtotal * val) / 100));
    } else {
      setDiscount(Math.min(val, totalEGP()));
    }
  };

  const subtotal = items.reduce((s, i) => s + i.selling_price * i.quantity, 0);
  const total = totalEGP();

  return (
    <div className="flex flex-col h-full" dir="rtl">
      <div className="px-4 py-3 border-b border-surface-border space-y-2">
        <div className="flex items-center justify-between">
          <h2 className="font-bold text-zinc-900">
            السلة <span className="text-zinc-400 font-normal">({items.length})</span>
          </h2>
          {items.length > 0 && (
            <span className="text-xs text-zinc-400">
              {items.reduce((s, i) => s + i.quantity, 0)} قطعة
            </span>
          )}
        </div>
        <div className="flex gap-1.5">
          <input ref={barcodeRef} value={barcode} onChange={(e) => setBarcode(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleBarcode()}
            className="input-field flex-1 text-xs ltr" dir="ltr" placeholder="باركود..." />
          <button onClick={handleBarcode} className="btn-primary text-xs px-3 py-1">+</button>
        </div>
      </div>

      <div className="flex-1 overflow-auto px-4 py-2 space-y-2">
        {items.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full text-center">
            <div className="text-zinc-200 text-4xl mb-3">🛒</div>
            <p className="text-zinc-400 text-sm">السلة فارغة</p>
            <p className="text-zinc-300 text-xs mt-1">اختر المنتجات للبدء</p>
          </div>
        )}
        {items.map((item) => (
          <div key={item.id} className="card p-3 space-y-2">
            <div className="flex justify-between items-start">
              <span className="font-medium text-sm text-zinc-900 truncate ml-2">{item.product.item_name}</span>
              <button onClick={() => removeItem(item.id)}
                className="text-rose-400 hover:text-rose-600 text-xs px-2 py-0.5 rounded-lg hover:bg-rose-50 transition-colors shrink-0">
                حذف
              </button>
            </div>
            <div className="flex items-center justify-between gap-2 text-sm">
              <div className="flex items-center gap-1">
                <button onClick={() => updateQuantity(item.id, Math.max(1, item.quantity - 1))}
                  className="w-7 h-7 rounded-lg bg-zinc-100 hover:bg-zinc-200 text-zinc-600 text-sm font-bold flex items-center justify-center transition-colors">
                  −
                </button>
                <span className="w-8 text-center font-bold text-zinc-900 text-sm">{item.quantity}</span>
                <button onClick={() => updateQuantity(item.id, item.quantity + 1)}
                  className="w-7 h-7 rounded-lg bg-zinc-100 hover:bg-zinc-200 text-zinc-600 text-sm font-bold flex items-center justify-center transition-colors">
                  +
                </button>
              </div>
              <div className="text-left">
                <div className="font-bold text-sm text-zinc-900">
                  {formatCurrency(item.selling_price * item.quantity, 'EGP')}
                </div>
                <div className="text-[10px] text-zinc-400">
                  {formatCurrency(item.selling_price, 'EGP')} / قطعة
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="border-t border-surface-border p-4 space-y-3">
        <div className="space-y-1.5">
          <div className="flex justify-between items-baseline text-sm">
            <span className="text-zinc-500">المجموع</span>
            <span className="text-zinc-700">{formatCurrency(subtotal, 'EGP')}</span>
          </div>

          {/* Discount */}
          <div>
            <button onClick={() => setShowDiscount(!showDiscount)}
              className="text-xs text-brand-600 hover:text-brand-700 flex items-center gap-1">
              {discountAmount > 0 ? `خصم: ${formatCurrency(discountAmount, 'EGP')}` : '+ إضافة خصم'}
            </button>
            {showDiscount && (
              <div className="flex gap-1.5 mt-1.5 items-center">
                <select value={discountType} onChange={(e) => setDiscountType(e.target.value as any)}
                  className="text-xs border border-zinc-200 rounded-lg px-2 py-1">
                  <option value="percent">%</option>
                  <option value="fixed">قيمة</option>
                </select>
                <input type="number" value={discountInput} onChange={(e) => setDiscountInput(e.target.value)}
                  onBlur={applyDiscount} onKeyDown={(e) => e.key === 'Enter' && applyDiscount()}
                  className="input-field text-xs flex-1" placeholder={discountType === 'percent' ? 'نسبة الخصم' : 'المبلغ'} />
                <button onClick={() => { setDiscount(0); setDiscountInput(''); setShowDiscount(false); }}
                  className="text-xs text-rose-500">إزالة</button>
              </div>
            )}
          </div>

          {discountAmount > 0 && (
            <div className="flex justify-between items-baseline text-sm">
              <span className="text-rose-500">الخصم</span>
              <span className="text-rose-500 font-medium">−{formatCurrency(discountAmount, 'EGP')}</span>
            </div>
          )}

          <div className="flex justify-between items-baseline pt-1.5 border-t border-zinc-100">
            <span className="text-zinc-500 text-sm">الإجمالي</span>
            <span className="text-xl font-bold text-zinc-900">{formatCurrency(total, 'EGP')}</span>
          </div>
        </div>

        <button onClick={onCheckout} disabled={items.length === 0}
          className="btn-primary w-full py-3 text-sm">
          إتمام البيع
        </button>
        <div className="text-[10px] text-zinc-400 text-center">
          F4 للدفع السريع · Esc للخروج
        </div>
      </div>
    </div>
  );
}

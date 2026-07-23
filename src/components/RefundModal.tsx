import { useState } from 'react';
import { useInvoiceStore } from '../stores/invoiceStore';
import { useProductStore } from '../stores/productStore';
import { api } from '../lib/api';
import { formatCurrency } from '../lib/currency';
import type { SavedInvoice } from '../stores/invoiceStore';

export function RefundModal({ invoice, onClose }: {
  invoice: SavedInvoice; onClose: () => void;
}) {
  const [confirm, setConfirm] = useState(false);
  const [done, setDone] = useState(false);

  const handleRefund = () => {
    const invoices = useInvoiceStore.getState().invoices;
    const updated = invoices.map((inv) =>
      inv.id === invoice.id ? { ...inv, status: 'returned' as const } : inv
    );
    localStorage.setItem('sro_invoices', JSON.stringify(updated));
    useInvoiceStore.setState({ invoices: updated });

    invoice.items.forEach((item) => {
      useProductStore.getState().decrementStock(item.product.name, -item.quantity);
    });

    // Also void via API
    api.voidInvoice(invoice.id, 'إرجاع من العميل').catch(() => {});

    setDone(true);
  };

  if (!confirm && !done) {
    return (
      <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4" dir="rtl">
        <div className="card p-6 w-full max-w-sm shadow-modal">
          <h2 className="text-lg font-bold text-zinc-900 mb-4">إرجاع الفاتورة</h2>

          <div className="bg-amber-50 rounded-xl p-4 mb-4 text-sm space-y-1">
            <div className="flex justify-between">
              <span className="text-zinc-600">رقم الفاتورة</span>
              <span className="font-bold">{invoice.id.slice(0, 8)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-zinc-600">التاريخ</span>
              <span>{new Date(invoice.date).toLocaleDateString('ar-EG')}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-zinc-600">الإجمالي</span>
              <span className="font-bold text-rose-600">{formatCurrency(invoice.total, 'EGP')}</span>
            </div>
            {invoice.profit !== undefined && (
              <div className="flex justify-between">
                <span className="text-zinc-600">الربح الملغي</span>
                <span className="text-rose-600">{formatCurrency(invoice.profit, 'EGP')}</span>
              </div>
            )}
          </div>

          <div className="text-sm text-zinc-500 mb-5">
            سيتم إلغاء الفاتورة وإعادة المنتجات إلى المخزون.
          </div>

          <div className="flex gap-2">
            <button onClick={() => setConfirm(true)}
              className="btn-danger flex-1">تأكيد الإرجاع</button>
            <button onClick={onClose} className="btn-secondary flex-1">إلغاء</button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4" dir="rtl">
      <div className="card p-6 w-full max-w-sm shadow-modal text-center">
        <div className="text-3xl mb-3">✓</div>
        <h2 className="text-lg font-bold text-zinc-900 mb-2">تم الإرجاع</h2>
        <p className="text-sm text-zinc-500 mb-4">تم إلغاء الفاتورة وإعادة المخزون.</p>
        <button onClick={handleRefund} className="btn-primary w-full">حسناً</button>
      </div>
    </div>
  );
}

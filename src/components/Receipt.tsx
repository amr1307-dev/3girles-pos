import { useCartStore } from '../stores/cartStore';
import { formatCurrency } from '../lib/currency';
import { printHtmlContent } from '../lib/print';

export function Receipt({ onClose }: { onClose: () => void }) {
  const { items, payments, totalEGP, discountAmount } = useCartStore();
  const total = totalEGP();
  const totalPaid = payments.reduce((s, p) => s + p.amount_egp, 0);
  const change = totalPaid - total;

  const invoiceNumber = `INV-${Date.now().toString().slice(-8)}`;
  const dateStr = new Date().toLocaleString('en-US', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });

  const handlePrint = async () => {
    const el = document.getElementById('thermal-receipt');
    if (!el) return;
    const printHtml = `
      <html>
        <head>
          <style>
            body { font-family: 'Courier New', Courier, monospace; padding: 10px; width: 80mm; margin: 0; font-size: 12px; line-height: 1.4; color: #000; }
            .text-center { text-align: center; }
            .text-left { text-align: left; }
            .mb-4 { margin-bottom: 16px; }
            .w-12 { width: 48px; height: 48px; }
            .mx-auto { margin-left: auto; margin-right: auto; }
            .text-lg { font-size: 16px; font-weight: bold; }
            .font-bold { font-weight: bold; }
            .font-mono { font-family: monospace; }
            .text-[11px] { font-size: 11px; }
            .text-[10px] { font-size: 10px; }
            .text-[9px] { font-size: 9px; }
            .text-xs { font-size: 11px; }
            .text-sm { font-size: 13px; }
            .flex { display: flex; }
            .justify-between { justify-content: space-between; }
            .space-y-2 > * + * { margin-top: 6px; }
            .space-y-1.5 > * + * { margin-top: 4px; }
            .space-y-1 > * + * { margin-top: 2px; }
            .border-b { border-bottom: 1px solid #ddd; }
            .pb-1 { padding-bottom: 4px; }
            .pb-1.5 { padding-bottom: 6px; }
            .pt-1.5 { padding-top: 6px; }
            .pt-2 { padding-top: 8px; }
            .border-t { border-top: 1px dashed #ccc; }
            hr { border: 0; border-top: 1px dashed #ccc; margin: 12px 0; }
            .text-rose-600 { color: #b91c1c; }
            .text-emerald-700 { color: #047857; }
            .text-zinc-400 { color: #a1a1aa; }
            .text-zinc-600 { color: #52525b; }
            .text-zinc-900 { color: #18181b; }
            .text-zinc-950 { color: #09090b; }
          </style>
        </head>
        <body dir="ltr">
          ${el.innerHTML}
        </body>
      </html>
    `;

    const api = (window as any).electronAPI;
    if (api && typeof api.printReceiptSilent === 'function') {
      try {
        await api.printReceiptSilent(printHtml);
      } catch (err) {
        console.error('Silent print failed, falling back to iframe print', err);
        printHtmlContent('إيصال فاتورة', el.innerHTML);
      }
    } else {
      printHtmlContent('إيصال فاتورة', el.innerHTML);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4" dir="ltr">
      <div className="card p-6 w-[340px] shadow-modal text-center bg-white rounded-2xl border border-zinc-150">
        
        {/* Invoice Print Template */}
        <div id="thermal-receipt" className="text-zinc-800">
          <div className="mb-4">
            <div className="w-12 h-12 rounded-xl bg-zinc-900 text-white flex items-center justify-center text-sm font-bold mx-auto mb-2">3G</div>
            <h2 className="text-lg font-bold tracking-tight text-zinc-950">3 GIRLS</h2>
            <p className="text-[11px] text-zinc-400 font-mono">Premium Tourist Retail · Egypt</p>
            <p className="text-[10px] text-zinc-400 font-mono mt-1">Invoice: {invoiceNumber}</p>
            <p className="text-[10px] text-zinc-400 font-mono">{dateStr}</p>
          </div>

          <hr className="border-dashed border-zinc-200 my-3" />

          {/* Items List */}
          <div className="text-left text-xs font-mono space-y-2 mb-3">
            <div className="flex justify-between font-bold text-zinc-950 border-b border-zinc-100 pb-1">
              <span>Item Description</span>
              <span>Total</span>
            </div>
            {items.map((item) => (
              <div key={item.id} className="space-y-0.5">
                <div className="flex justify-between">
                  <span className="text-zinc-900 font-semibold">{item.product.item_name}</span>
                  <span className="font-bold text-zinc-950">{formatCurrency(item.selling_price * item.quantity, 'EGP')}</span>
                </div>
                <div className="text-[10px] text-zinc-400">
                  {item.quantity} x {formatCurrency(item.selling_price, 'EGP')}
                </div>
              </div>
            ))}
          </div>

          <hr className="border-dashed border-zinc-200 my-3" />

          {/* Totals & Payments */}
          <div className="text-left text-xs font-mono space-y-1.5">
            {discountAmount > 0 && (
              <div className="flex justify-between text-rose-600">
                <span>Discount</span>
                <span>-{formatCurrency(discountAmount, 'EGP')}</span>
              </div>
            )}
            
            <div className="flex justify-between font-bold text-sm text-zinc-950 border-b border-zinc-150 pb-1.5">
              <span>Total Amount</span>
              <span>{formatCurrency(total, 'EGP')}</span>
            </div>

            <div className="pt-1.5 space-y-1">
              <div className="text-[10px] text-zinc-400 uppercase tracking-wider font-semibold">Payments Recieved</div>
              {payments.map((p, i) => (
                <div key={i} className="flex justify-between text-zinc-600 text-[11px]">
                  <span>{p.method === 'cash' ? 'Cash' : 'Card'} ({p.currency})</span>
                  <span>{formatCurrency(p.amount, p.currency)}</span>
                </div>
              ))}
            </div>

            {change > 0 && (
              <div className="flex justify-between text-emerald-700 font-bold pt-2 border-t border-dashed border-zinc-200 text-sm">
                <span>Change Returned</span>
                <span>{formatCurrency(change, 'EGP')}</span>
              </div>
            )}
          </div>

          <hr className="border-dashed border-zinc-200 my-3" />

          <div className="text-center space-y-1">
            <p className="text-[11px] font-bold text-zinc-800">Thank you for shopping with us!</p>
            <p className="text-[9px] text-zinc-400">Genuine Leather & Handcrafted Gifts</p>
            <p className="text-[9px] text-zinc-400 font-mono">Hurghada, Red Sea, Egypt</p>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex gap-3 mt-6">
          <button onClick={handlePrint}
            className="btn-secondary flex-1 py-2 text-xs font-bold bg-zinc-100 hover:bg-zinc-200 text-zinc-800 border-none rounded-xl">
            Print Invoice
          </button>
          <button onClick={onClose}
            className="btn-primary flex-1 py-2 text-xs font-bold bg-zinc-950 hover:bg-zinc-900 text-white rounded-xl">
            Done
          </button>
        </div>
      </div>
    </div>
  );
}

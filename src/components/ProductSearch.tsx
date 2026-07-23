import { useEffect, useRef } from 'react';
import { useSearchStore } from '../stores/searchStore';
import { useProductStore } from '../stores/productStore';
import { useCartStore } from '../stores/cartStore';
import { useBarcodeScanner } from '../lib/barcode';

export function ProductSearch() {
  const setQuery = useSearchStore((s) => s.setQuery);
  const query = useSearchStore((s) => s.query);
  const products = useProductStore((s) => s.products);
  const addItem = useCartStore((s) => s.addItem);
  const ref = useRef<HTMLInputElement>(null);

  useBarcodeScanner((barcode) => {
    // 1. Handle scale weighted barcodes (EAN-13 starting with 2)
    if (barcode.length === 13 && barcode.startsWith('2')) {
      const skuB = barcode.slice(2, 7);
      const gramsB = parseInt(barcode.slice(7, 12)) || 0;
      const qtyB = gramsB / 1000;

      let found = products.find((p) => p.barcode === skuB || p.name === skuB || (p.barcode || '').endsWith(skuB));

      if (!found) {
        const skuA = barcode.slice(1, 6);
        const gramsA = parseInt(barcode.slice(6, 11)) || 0;
        const qtyA = gramsA / 1000;

        found = products.find((p) => p.barcode === skuA || p.name === skuA || (p.barcode || '').endsWith(skuA));
        if (found && qtyA > 0) {
          addItem({
            id: crypto.randomUUID(), product: found, quantity: qtyA,
            cost_price: found.cost_price || 0, selling_price: found.standard_rate || 0,
            currency: 'EGP', exchange_rate: 1,
          });
          return;
        }
      } else if (qtyB > 0) {
        addItem({
          id: crypto.randomUUID(), product: found, quantity: qtyB,
          cost_price: found.cost_price || 0, selling_price: found.standard_rate || 0,
          currency: 'EGP', exchange_rate: 1,
        });
        return;
      }
    }

    // 2. Default standard barcode match
    const found = products.find((p) => p.barcode === barcode || p.name === barcode);
    if (found) {
      addItem({
        id: crypto.randomUUID(), product: found, quantity: 1,
        cost_price: found.cost_price || 0, selling_price: found.standard_rate || 0,
        currency: 'EGP', exchange_rate: 1,
      });
    } else {
      setQuery(barcode);
    }
  });

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'F2') {
        e.preventDefault();
        ref.current?.focus();
        ref.current?.select();
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

  return (
    <div className="relative">
      <span className="absolute right-4 top-1/2 -translate-y-1/2 text-zinc-400 text-sm">🔍</span>
      <input data-search ref={ref}
        className="input-field pr-10"
        placeholder="ابحث أو امسح الباركود... (F2)"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      {query && (
        <button onClick={() => setQuery('')}
          className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-600 text-sm">
          ✕
        </button>
      )}
    </div>
  );
}

import { useState, useEffect, useMemo } from 'react';
import { api } from '../lib/api';
import { useCartStore } from '../stores/cartStore';
import { useSearchStore } from '../stores/searchStore';
import { useProductStore } from '../stores/productStore';
import { useCategoryStore } from '../stores/categoryStore';
import type { Product } from '../types';

export function ProductGrid() {
  const [apiProducts, setApiProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [catStack, setCatStack] = useState<string[]>([]);
  const [brandId, setBrandId] = useState('');
  const addItem = useCartStore((s) => s.addItem);
  const query = useSearchStore((s) => s.query);
  const stock = useProductStore((s) => s.stock);
  const setProductsStore = useProductStore((s) => s.setProducts);
  const localProducts = useProductStore((s) => s.localProducts);
  const { categories, brands } = useCategoryStore();

  const currentCatId = catStack[catStack.length - 1] || '';

  // Merge local + API products
  const products = useMemo(() => {
    const map = new Map<string, Product>();
    apiProducts.forEach((p) => map.set(p.name, p));
    localProducts.forEach((p) => map.set(p.name, p));
    return Array.from(map.values());
  }, [apiProducts, localProducts]);

  useEffect(() => {
    api.getProducts({ limit: 200 }).then((data) => {
      const list: Product[] = data?.data || [];
      setApiProducts(list);
      setProductsStore(list);
    }).catch(() => setApiProducts([]))
    .finally(() => setLoading(false));
  }, []);

  // Build nav path from the category stack
  const currentCat = categories.find((c) => c.id === currentCatId);
  const children = useMemo(() => {
    return categories.filter((c) => c.parentId === currentCatId);
  }, [categories, currentCatId]);
  const isLeaf = children.length === 0;

  // Breadcrumb: IDs leading to current selection
  const breadcrumb = useMemo(() => {
    const trail: { id: string; name: string }[] = [];
    let id = currentCatId;
    while (id) {
      const c = categories.find((cat) => cat.id === id);
      if (!c) break;
      trail.unshift({ id: c.id, name: c.name });
      id = c.parentId || '';
    }
    return trail;
  }, [categories, currentCatId]);

  // Navigate
  const goTo = (id: string) => setCatStack([...catStack.slice(0, catStack.indexOf(id) + 1)]);
  const goDeeper = (id: string) => setCatStack([...catStack, id]);
  const goRoot = () => { setCatStack([]); setBrandId(''); };

  // Filter products
  const filtered = useMemo(() => {
    let list = products;

    // Filter by categoryId (local products) or text match (API products)
    const leafCat = currentCat || breadcrumb[breadcrumb.length - 1];
    if (leafCat) {
      const kw = leafCat.name.toLowerCase();
      list = list.filter((p) =>
        p.categoryId === leafCat.id ||
        (p.item_name || '').toLowerCase().includes(kw) ||
        (p.item_group || '').toLowerCase().includes(kw)
      );
    }

    if (brandId) {
      const brand = brands.find((b) => b.id === brandId);
      if (brand) {
        const q = brand.name.toLowerCase();
        list = list.filter((p) =>
          p.brandId === brandId ||
          (p.item_name || '').toLowerCase().includes(q)
        );
      }
    }

    if (query) {
      const q = query.toLowerCase();
      list = list.filter((p) =>
        p.item_name?.toLowerCase().includes(q) ||
        p.item_group?.toLowerCase().includes(q) ||
        p.name?.toLowerCase().includes(q) ||
        p.barcode?.toLowerCase().includes(q)
      );
    }

    return list;
  }, [products, currentCat, breadcrumb, brandId, query, brands]);

  const handleAdd = (p: Product) => {
    addItem({
      id: crypto.randomUUID(),
      product: p,
      quantity: 1,
      cost_price: p.cost_price || 0,
      selling_price: p.standard_rate || 0,
      currency: 'EGP',
      exchange_rate: 1,
    });
  };

  if (loading) {
    return (
      <div className="space-y-3" dir="rtl">
        <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
          {[1,2,3,4,5,6,7,8].map((i) => <div key={i} className="h-24 bg-zinc-100 rounded-2xl animate-pulse" />)}
        </div>
      </div>
    );
  }

  // === LEVEL 1: Root categories ===
  if (!currentCatId && !query) {
    const rootCats = categories.filter((c) => !c.parentId);
    return (
      <div dir="rtl">
        <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2">
          {rootCats.map((cat) => (
            <button key={cat.id} onClick={() => goDeeper(cat.id)}
              className="card p-4 text-center hover:shadow-elevated hover:-translate-y-0.5 transition-all duration-150 cursor-pointer flex flex-col items-center gap-1">
              <span className="text-2xl">{cat.icon || '📦'}</span>
              <span className="font-bold text-xs text-zinc-900 leading-tight">{cat.name}</span>
            </button>
          ))}
        </div>
        {products.length === 0 && (
          <div className="text-center py-12 text-zinc-400 text-sm mt-4">لا توجد منتجات</div>
        )}
      </div>
    );
  }

  // === LEVEL 2+: Show children or products ===
  // If this category has children, show them as navigation (unless searching)
  if (!isLeaf && !query) {
    return (
      <div dir="rtl" className="space-y-3">
        {/* Breadcrumb */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <button onClick={goRoot} className="text-xs text-brand-600 hover:text-brand-700 font-medium">← الأقسام</button>
          {breadcrumb.map((b, i) => (
            <span key={b.id} className="flex items-center gap-1.5">
              <span className="text-zinc-300">/</span>
              <button onClick={() => goTo(b.id)}
                className={`text-xs ${i === breadcrumb.length - 1 ? 'text-zinc-800 font-bold' : 'text-brand-600 hover:text-brand-700'}`}>
                {b.name}
              </button>
            </span>
          ))}
        </div>

        <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2">
          {children.map((child) => (
            <button key={child.id} onClick={() => goDeeper(child.id)}
              className="card p-4 text-center hover:shadow-elevated hover:-translate-y-0.5 transition-all duration-150 cursor-pointer flex flex-col items-center gap-1">
              <span className="text-2xl">{child.icon || '📂'}</span>
              <span className="font-bold text-xs text-zinc-900 leading-tight">{child.name}</span>
            </button>
          ))}
        </div>
      </div>
    );
  }

  // === LEAF: Show products ===
  return (
    <div className="space-y-3" dir="rtl">
      {/* Breadcrumb */}
      <div className="flex items-center gap-1.5 flex-wrap">
        <button onClick={goRoot} className="text-xs text-brand-600 hover:text-brand-700 font-medium">← الأقسام</button>
        {breadcrumb.map((b, i) => (
          <span key={b.id} className="flex items-center gap-1.5">
            <span className="text-zinc-300">/</span>
            <button onClick={() => goTo(b.id)}
              className={`text-xs ${i === breadcrumb.length - 1 ? 'text-zinc-800 font-bold' : 'text-brand-600 hover:text-brand-700'}`}>
              {b.name}
            </button>
          </span>
        ))}
      </div>

      {/* Brand filter */}
      {brands.length > 0 && (
        <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-none">
          <button onClick={() => setBrandId('')}
            className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
              !brandId ? 'bg-zinc-800 text-white' : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200'
            }`}>كل الماركات</button>
          {brands.map((b) => (
            <button key={b.id} onClick={() => setBrandId(b.id)}
              className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
                brandId === b.id ? 'bg-zinc-800 text-white' : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200'
              }`}>{b.name}</button>
          ))}
        </div>
      )}

      <div className="text-xs text-zinc-400">{filtered.length} منتج</div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
        {filtered.length === 0 && (
          <div className="col-span-full text-center py-8">
            <div className="text-zinc-200 text-3xl mb-1">🔍</div>
            <p className="text-zinc-400 text-sm">
              {query ? `لا توجد نتائج لـ "${query}"` : 'لا توجد منتجات في هذا القسم'}
            </p>
          </div>
        )}
        {filtered.map((p) => {
          const qty = stock[p.name];
          const outOfStock = qty === 0;
          return (
            <button key={p.name} onClick={() => handleAdd(p)}
              disabled={outOfStock}
              className={`card relative p-3 text-right group text-left
                ${outOfStock ? 'opacity-35 cursor-not-allowed' : 'hover:shadow-elevated hover:-translate-y-0.5 cursor-pointer'}
                transition-all duration-150`}>
              <div className="flex items-center gap-2 mb-1.5">
                <div className="w-7 h-7 rounded-lg bg-zinc-100 flex items-center justify-center text-sm">
                  {categories.find((c) => c.id === catStack[0])?.icon || '📦'}
                </div>
                {qty !== undefined && (
                  <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-medium
                    ${qty > 10 ? 'bg-emerald-50 text-emerald-600' :
                      qty > 0 ? 'bg-amber-50 text-amber-600' :
                      'bg-rose-50 text-rose-600'}`}>{qty}</span>
                )}
              </div>
              <div className="text-xs font-medium text-zinc-900 leading-snug mb-1.5 line-clamp-2">{p.item_name}</div>
              <div className="text-[11px] text-zinc-400">
                <span className="font-medium text-zinc-600">{p.standard_rate?.toFixed(0)} ج.م</span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

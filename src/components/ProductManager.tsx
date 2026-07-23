import { useState, useMemo, useEffect, useRef } from 'react';
import { api } from '../lib/api';
import { useProductStore } from '../stores/productStore';
import { useCategoryStore } from '../stores/categoryStore';
import type { Product } from '../types';

function emptyForm() {
  return { item_name: '', standard_rate: 0, cost_price: 0, categoryId: '', brandId: '', barcode: '', description: '', stock: 0 };
}

export function ProductManager({ onBack }: { onBack: () => void }) {
  const { localProducts, addLocalProduct, updateLocalProduct, deleteLocalProduct, stock, setStock } = useProductStore();
  const { categories, brands } = useCategoryStore();
  const [apiProducts, setApiProducts] = useState<Product[]>([]);
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('');
  const [tab, setTab] = useState<'local' | 'api'>('local');
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm());

  useEffect(() => {
    api.getProducts({ limit: 100 }).then((d) => setApiProducts(d?.data || [])).catch(() => {});
  }, []);

  const allCats = useMemo(() => {
    const flat: { id: string; name: string; depth: number }[] = [];
    function walk(parentId: string | null, depth: number) {
      categories.filter((c) => c.parentId === parentId).forEach((c) => {
        flat.push({ id: c.id, name: c.name, depth });
        walk(c.id, depth + 1);
      });
    }
    walk(null, 0);
    return flat;
  }, [categories]);

  const filtered = useMemo(() => {
    const src = tab === 'local' ? localProducts : apiProducts;
    let list = src;
    if (search) { const q = search.toLowerCase(); list = list.filter((p) => p.item_name?.toLowerCase().includes(q) || p.barcode?.toLowerCase().includes(q)); }
    if (catFilter) list = list.filter((p) => p.categoryId === catFilter);
    return list;
  }, [localProducts, apiProducts, search, catFilter, tab]);

  const openAdd = () => {
    setForm(emptyForm());
    setEditing(null);
    setShowModal(true);
  };

  const openEdit = (p: Product) => {
    setForm({
      item_name: p.item_name, standard_rate: p.standard_rate || 0, cost_price: p.cost_price || 0,
      categoryId: p.categoryId || '', brandId: p.brandId || '', barcode: p.barcode || '',
      description: p.description || '', stock: stock[p.name] || 0,
    });
    setEditing(p.name);
    setShowModal(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.item_name.trim()) return;
    const name = editing || `LOCAL-${crypto.randomUUID().slice(0, 8)}`;
    const barcode = form.barcode || name;
    const product: Product = {
      name, item_name: form.item_name.trim(), standard_rate: form.standard_rate,
      cost_price: form.cost_price, categoryId: form.categoryId || undefined,
      brandId: form.brandId || undefined, barcode, description: form.description,
    };
    if (editing) {
      updateLocalProduct(editing, product);
    } else {
      addLocalProduct(product);
    }
    if (form.stock > 0) setStock(name, form.stock);
    setShowModal(false);
  };

  const handleDelete = (name: string) => {
    if (confirm('حذف هذا المنتج؟')) deleteLocalProduct(name);
  };

  return (
    <div className="min-h-screen bg-zinc-50" dir="rtl">
      <header className="bg-white border-b border-zinc-200 px-6 py-4 flex items-center gap-3">
        <button onClick={onBack} className="text-sm text-brand-600 hover:text-brand-700 font-medium">← الرئيسية</button>
        <div className="w-8 h-8 rounded-lg bg-brand-600 text-white flex items-center justify-center text-xs font-bold">3G</div>
        <h1 className="font-bold text-zinc-900">إدارة المنتجات</h1>
        <span className="text-xs text-zinc-400 bg-zinc-100 px-2 py-1 rounded-lg">{localProducts.length} محلي · {apiProducts.length} ERPNext</span>
      </header>

      <div className="max-w-6xl mx-auto p-4 lg:p-6 space-y-4">
        {/* Actions bar */}
        <div className="flex items-center gap-3 flex-wrap">
          <div className="flex bg-zinc-100 rounded-lg p-0.5">
            <button onClick={() => { setTab('local'); setSearch(''); setCatFilter(''); }}
              className={`px-4 py-1.5 rounded-md text-sm font-medium transition-colors ${tab === 'local' ? 'bg-white shadow-sm text-zinc-900' : 'text-zinc-500 hover:text-zinc-700'}`}>
              محلي ({localProducts.length})
            </button>
            <button onClick={() => { setTab('api'); setSearch(''); setCatFilter(''); }}
              className={`px-4 py-1.5 rounded-md text-sm font-medium transition-colors ${tab === 'api' ? 'bg-white shadow-sm text-zinc-900' : 'text-zinc-500 hover:text-zinc-700'}`}>
              ERPNext ({apiProducts.length})
            </button>
          </div>
          <input className="input-field flex-1 min-w-[150px]" placeholder="بحث..."
            value={search} onChange={(e) => setSearch(e.target.value)} />
          <select value={catFilter} onChange={(e) => setCatFilter(e.target.value)} className="input-field w-auto">
            <option value="">جميع التصنيفات</option>
            {allCats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          {tab === 'local' && (
            <button onClick={openAdd} className="btn-primary text-sm py-2 px-5 font-bold">+ إضافة منتج</button>
          )}
        </div>

        {/* Table */}
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-zinc-50 border-b border-zinc-200">
                  <th className="text-right p-3 text-xs text-zinc-500 font-medium">الاسم</th>
                  <th className="text-right p-3 text-xs text-zinc-500 font-medium">سعر البيع</th>
                  <th className="text-right p-3 text-xs text-zinc-500 font-medium">المخزون</th>
                  <th className="text-right p-3 text-xs text-zinc-500 font-medium">التصنيف</th>
                  <th className="text-right p-3 text-xs text-zinc-500 font-medium">البراند</th>
                  <th className="text-right p-3 text-xs text-zinc-500 font-medium">الباركود</th>
                  {tab === 'local' && <th className="text-center p-3 text-xs text-zinc-500 font-medium w-24">إجراءات</th>}
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 && (
                  <tr><td colSpan={tab === 'local' ? 7 : 6} className="text-center py-16 text-zinc-400">
                    {tab === 'local' ? 'لا توجد منتجات محلية — اضف منتج جديد' : 'لا توجد منتجات مستوردة من ERPNext'}
                  </td></tr>
                )}
                {filtered.map((p) => {
                  const qty = stock[p.name];
                  const cat = allCats.find((c) => c.id === p.categoryId);
                  const brand = brands.find((b) => b.id === p.brandId);
                  return (
                    <tr key={p.name} className="border-b border-zinc-100 hover:bg-zinc-50">
                      <td className="p-3">
                        <div className="font-medium text-zinc-900 truncate max-w-[200px]">{p.item_name}</div>
                        {p.description && <div className="text-[10px] text-zinc-400 truncate max-w-[200px]">{p.description}</div>}
                      </td>
                      <td className="p-3 text-zinc-700 font-medium">{p.standard_rate?.toFixed(0)} ج.م</td>
                      <td className="p-3">
                        <span className={`text-xs font-semibold ${qty === 0 ? 'text-rose-500' : qty <= 5 ? 'text-amber-600' : 'text-zinc-700'}`}>
                          {qty ?? 0}
                        </span>
                      </td>
                      <td className="p-3"><span className="text-xs text-zinc-500">{cat?.name || '-'}</span></td>
                      <td className="p-3"><span className="text-xs text-zinc-500">{brand?.name || '-'}</span></td>
                      <td className="p-3"><span className="text-xs text-zinc-400 font-mono" dir="ltr">{p.barcode || '-'}</span></td>
                      {tab === 'local' && (
                        <td className="p-3">
                          <div className="flex items-center justify-center gap-1.5">
                            <button onClick={() => openEdit(p)}
                              className="px-3 py-1.5 rounded-lg text-xs font-medium bg-brand-50 text-brand-700 hover:bg-brand-100 transition-colors">
                              تعديل
                            </button>
                            <button onClick={() => handleDelete(p.name)}
                              className="px-3 py-1.5 rounded-lg text-xs font-medium bg-rose-50 text-rose-600 hover:bg-rose-100 transition-colors">
                              حذف
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {showModal && (
        <ProductFormModal
          editing={editing}
          form={form}
          allCats={allCats}
          brands={brands}
          onFormChange={setForm}
          onSubmit={handleSubmit}
          onClose={() => setShowModal(false)}
        />
      )}
    </div>
  );
}

function ProductFormModal({ editing, form, allCats, brands, onFormChange, onSubmit, onClose }: {
  editing: string | null;
  form: ReturnType<typeof emptyForm>;
  allCats: { id: string; name: string; depth: number }[];
  brands: { id: string; name: string }[];
  onFormChange: (f: typeof form) => void;
  onSubmit: (e: React.FormEvent) => void;
  onClose: () => void;
}) {
  const nameRef = useRef<HTMLInputElement>(null);
  useEffect(() => { setTimeout(() => nameRef.current?.focus(), 50); }, []);
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30" onClick={onClose}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg mx-4 p-6 max-h-[90vh] overflow-auto" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-5">
          <h2 className="font-bold text-lg text-zinc-900">{editing ? 'تعديل المنتج' : 'إضافة منتج جديد'}</h2>
          <button onClick={onClose} className="text-zinc-400 hover:text-zinc-600 text-xl">✕</button>
        </div>
        <form onSubmit={onSubmit} className="space-y-3" autoComplete="off">
          <div>
            <label className="text-xs text-zinc-500 mb-1 block">الاسم *</label>
            <input ref={nameRef} required value={form.item_name} onChange={(e) => onFormChange({ ...form, item_name: e.target.value })}
              className="input-field" placeholder="اسم المنتج" />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-xs text-zinc-500 mb-1 block">سعر البيع</label>
              <input type="number" value={form.standard_rate || ''} onChange={(e) => onFormChange({ ...form, standard_rate: +e.target.value })}
                className="input-field" placeholder="0" />
            </div>
            <div>
              <label className="text-xs text-zinc-500 mb-1 block">سعر الشراء</label>
              <input type="number" value={form.cost_price || ''} onChange={(e) => onFormChange({ ...form, cost_price: +e.target.value })}
                className="input-field" placeholder="0" />
            </div>
          </div>
          <div>
            <label className="text-xs text-zinc-500 mb-1 block">التصنيف</label>
            <select value={form.categoryId} onChange={(e) => onFormChange({ ...form, categoryId: e.target.value })} className="input-field">
              <option value="">بدون تصنيف</option>
              {allCats.map((c) => (
                <option key={c.id} value={c.id}>{'\u00A0'.repeat(c.depth * 2)}{c.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs text-zinc-500 mb-1 block">البراند</label>
            <select value={form.brandId} onChange={(e) => onFormChange({ ...form, brandId: e.target.value })} className="input-field">
              <option value="">بدون براند</option>
              {brands.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-xs text-zinc-500 mb-1 block">المخزون</label>
              <input type="number" min="0" value={form.stock || ''} onChange={(e) => onFormChange({ ...form, stock: +e.target.value })}
                className="input-field" placeholder="0" />
            </div>
            <div>
              <label className="text-xs text-zinc-500 mb-1 block">الباركود</label>
              <input value={form.barcode} onChange={(e) => onFormChange({ ...form, barcode: e.target.value })}
                className="input-field ltr" placeholder="تلقائي" dir="ltr" />
            </div>
          </div>
          <div>
            <label className="text-xs text-zinc-500 mb-1 block">وصف (اختياري)</label>
            <textarea value={form.description} onChange={(e) => onFormChange({ ...form, description: e.target.value })}
              className="input-field" rows={2} placeholder="ملاحظات داخلية" />
          </div>
          <div className="flex gap-2 pt-2">
            <button type="submit" className="btn-primary flex-1 py-2.5 text-sm">{editing ? 'تحديث' : '💾 حفظ'}</button>
            <button type="button" onClick={onClose} className="btn-ghost text-sm px-5">إلغاء</button>
          </div>
        </form>
      </div>
    </div>
  );
}

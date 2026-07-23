import { useState, useEffect } from 'react';
import { useCategoryStore, type Category } from '../stores/categoryStore';

const DEFAULT_ICONS = ['📦', '👜', '👝', '👛', '🎒', '🔗', '💳', '👞', '🩴', '👡', '🌍', '🌏', '🇪🇬', '🧶', '🐄', '🐪', '🏺', '📿', '🎁', '👕', '👟', '💍', '🧴', '🍫', '🪑', '🖼️', '📚', '🧸'];

export function CategoryManager({ onBack }: { onBack: () => void }) {
  const { categories, brands, fetchCategories, addCategory, updateCategory, removeCategory, addBrand, removeBrand } = useCategoryStore();
  const [tab, setTab] = useState<'cats' | 'brands'>('cats');
  const [catName, setCatName] = useState('');
  const [catIcon, setCatIcon] = useState('📦');
  const [catParent, setCatParent] = useState<string>('');
  const [brandName, setBrandName] = useState('');

  // Editing Category state
  const [editingCat, setEditingCat] = useState<Category | null>(null);
  const [editName, setEditName] = useState('');
  const [editIcon, setEditIcon] = useState('📦');
  const [editParent, setEditParent] = useState<string>('');

  useEffect(() => {
    fetchCategories();
  }, []);

  const mains = categories.filter((c) => !c.parentId);
  const subs = (parentId: string) => categories.filter((c) => c.parentId === parentId);

  const handleAddCat = async () => {
    if (!catName.trim()) {
      alert('يرجى كتابة اسم التصنيف');
      return;
    }
    const id = `cat-${Date.now()}`;
    await addCategory({ id, name: catName.trim(), parentId: catParent || null, icon: catIcon });
    setCatName('');
    setCatIcon('📦');
    setCatParent('');
  };

  const handleOpenEditModal = (cat: Category) => {
    setEditingCat(cat);
    setEditName(cat.name);
    setEditIcon(cat.icon || '📦');
    setEditParent(cat.parentId || '');
  };

  const handleSaveEditCategory = async () => {
    if (!editingCat || !editName.trim()) return;
    await updateCategory(editingCat.id, {
      name: editName.trim(),
      icon: editIcon,
      parentId: editParent || null,
    });
    setEditingCat(null);
  };

  const handleAddBrand = () => {
    if (!brandName.trim()) return;
    addBrand({ id: `brand-${Date.now()}`, name: brandName.trim() });
    setBrandName('');
  };

  return (
    <div className="min-h-screen bg-zinc-50" dir="rtl">
      {/* Header */}
      <header className="bg-white border-b border-zinc-200 px-6 py-4 flex items-center justify-between shadow-sm">
        <div className="flex items-center gap-3">
          <button onClick={onBack} className="btn-ghost text-sm px-3 py-1.5 font-bold flex items-center gap-1">
            ← الرئيسية
          </button>
          <div className="h-6 w-px bg-zinc-200" />
          <h1 className="font-bold text-zinc-900 text-lg flex items-center gap-2">
            <span>🏷️</span> إدارة التصنيفات الرئيسية والفرعية
          </h1>
        </div>
      </header>

      <main className="max-w-4xl mx-auto p-6 space-y-6">
        {/* Navigation Tabs */}
        <div className="flex gap-2">
          <button
            onClick={() => setTab('cats')}
            className={`px-5 py-2.5 rounded-xl text-sm font-bold transition-all ${
              tab === 'cats'
                ? 'bg-zinc-950 text-white shadow-md'
                : 'bg-white text-zinc-600 hover:bg-zinc-100 border border-zinc-200'
            }`}
          >
            📂 الهيكل الشجري للتصنيفات ({categories.length})
          </button>
          <button
            onClick={() => setTab('brands')}
            className={`px-5 py-2.5 rounded-xl text-sm font-bold transition-all ${
              tab === 'brands'
                ? 'bg-zinc-950 text-white shadow-md'
                : 'bg-white text-zinc-600 hover:bg-zinc-100 border border-zinc-200'
            }`}
          >
            🏷️ الماركات والبراندات ({brands.length})
          </button>
        </div>

        {tab === 'cats' ? (
          <>
            {/* Add Category Card */}
            <div className="card p-6 bg-white rounded-2xl border border-zinc-200 shadow-sm space-y-4">
              <h3 className="text-base font-bold text-zinc-900 flex items-center gap-2">
                <span>✨</span> إضافة تصنيف جديد (رئيسي أو فرعي)
              </h3>
              
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-zinc-700 mb-1">الرمز / الأيقونة</label>
                  <select
                    value={catIcon}
                    onChange={(e) => setCatIcon(e.target.value)}
                    className="select-field text-lg text-center"
                  >
                    {DEFAULT_ICONS.map((ic) => (
                      <option key={ic} value={ic}>
                        {ic} {ic}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-zinc-700 mb-1">اسم التصنيف *</label>
                  <input
                    value={catName}
                    onChange={(e) => setCatName(e.target.value)}
                    placeholder="مثال: شنط حريمي / جلد بقري"
                    className="input-field text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-zinc-700 mb-1">التصنيف الأب (الرئيسي)</label>
                  <select
                    value={catParent}
                    onChange={(e) => setCatParent(e.target.value)}
                    className="select-field text-sm font-bold"
                  >
                    <option value="">-- تصنيف رئيسي جديد --</option>
                    {mains.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.icon} {m.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex justify-end pt-2">
                <button
                  onClick={handleAddCat}
                  className="btn-primary py-2.5 px-6 text-sm font-bold bg-zinc-950 hover:bg-zinc-900 text-white rounded-xl shadow-sm"
                >
                  + إضافة التصنيف للنظام
                </button>
              </div>
            </div>

            {/* Tree View of Main & Sub Categories */}
            {mains.length === 0 ? (
              <div className="card p-12 text-center text-zinc-400 space-y-2 bg-white rounded-2xl border border-zinc-200">
                <div className="text-4xl">📂</div>
                <p className="text-sm font-bold">لا توجد تصنيفات معرفة حتى الآن.</p>
              </div>
            ) : (
              <div className="space-y-4">
                <h3 className="text-sm font-bold text-zinc-700">قائمة التصنيفات الرئيسية والفرعية بالنظام:</h3>
                {mains.map((m) => {
                  const currentSubs = subs(m.id);
                  return (
                    <div key={m.id} className="card p-5 bg-white rounded-2xl border border-zinc-200 shadow-sm space-y-3">
                      {/* Main Category Header Row */}
                      <div className="flex items-center justify-between border-b border-zinc-100 pb-3">
                        <div className="flex items-center gap-3">
                          <span className="text-2xl p-2 bg-zinc-100 rounded-xl">{m.icon}</span>
                          <div>
                            <h4 className="font-bold text-zinc-900 text-base flex items-center gap-2">
                              {m.name}
                              <span className="text-xs bg-zinc-100 text-zinc-600 px-2 py-0.5 rounded-md font-normal">
                                {currentSubs.length} تصنيف فرعي
                              </span>
                            </h4>
                          </div>
                        </div>

                        {/* Main Category Actions */}
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => {
                              setCatParent(m.id);
                              window.scrollTo({ top: 0, behavior: 'smooth' });
                            }}
                            className="btn-ghost py-1.5 px-3 text-xs font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-lg"
                            title="إضافة تصنيف فرعي داخل هذا التصنيف"
                          >
                            ➕ إضافة فرعي
                          </button>
                          <button
                            onClick={() => handleOpenEditModal(m)}
                            className="btn-ghost py-1.5 px-3 text-xs font-bold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-lg"
                            title="تعديل اسم التصنيف الرئيسي أو رمز الأيقونة"
                          >
                            ✏️ تعديل
                          </button>
                          <button
                            onClick={() => {
                              if (confirm(`هل أنت تأكد من رغبتك في حذف التصنيف الرئيسي "${m.name}" وجميع التصنيفات الفرعية التابعة له؟`)) {
                                removeCategory(m.id);
                              }
                            }}
                            className="btn-ghost py-1.5 px-3 text-xs font-bold text-rose-700 bg-rose-50 hover:bg-rose-100 rounded-lg"
                            title="حذف التصنيف الرئيسي"
                          >
                            🗑️ حذف
                          </button>
                        </div>
                      </div>

                      {/* Sub-Categories Chips Grid */}
                      {currentSubs.length > 0 ? (
                        <div className="pt-1">
                          <div className="text-xs font-bold text-zinc-400 mb-2">التصنيفات الفرعية التابعة:</div>
                          <div className="flex flex-wrap gap-2">
                            {currentSubs.map((s) => (
                              <div
                                key={s.id}
                                className="inline-flex items-center gap-2 bg-zinc-50 border border-zinc-200 rounded-xl px-3 py-1.5 text-xs font-medium text-zinc-800 shadow-2xs hover:border-zinc-300 transition-colors"
                              >
                                <span>{s.icon}</span>
                                <span className="font-bold text-zinc-900">{s.name}</span>
                                <div className="flex items-center gap-1 border-r border-zinc-200 pr-1.5 mr-1">
                                  <button
                                    onClick={() => handleOpenEditModal(s)}
                                    className="text-indigo-600 hover:text-indigo-800 p-0.5 rounded font-bold"
                                    title="تعديل هذا التصنيف الفرعي"
                                  >
                                    ✏️
                                  </button>
                                  <button
                                    onClick={() => {
                                      if (confirm(`هل أنت تأكد من حذف التصنيف الفرعي "${s.name}"؟`)) {
                                        removeCategory(s.id);
                                      }
                                    }}
                                    className="text-rose-500 hover:text-rose-700 p-0.5 rounded font-bold"
                                    title="حذف هذا التصنيف الفرعي"
                                  >
                                    ✕
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      ) : (
                        <div className="text-xs text-zinc-400 italic pt-1">
                          لا توجد تصنيفات فرعية مضافة حتى الآن تحت هذا التصنيف.
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </>
        ) : (
          <>
            {/* Brands Management */}
            <div className="card p-6 bg-white rounded-2xl border border-zinc-200 shadow-sm space-y-4">
              <h3 className="text-base font-bold text-zinc-900">إضافة براند جديد</h3>
              <div className="flex items-center gap-2">
                <input
                  value={brandName}
                  onChange={(e) => setBrandName(e.target.value)}
                  placeholder="مثال: Hermes, Gucci, Louis Vuitton..."
                  className="input-field flex-1 text-sm"
                />
                <button onClick={handleAddBrand} className="btn-primary py-2.5 px-6 text-sm font-bold bg-zinc-950 hover:bg-zinc-900 text-white rounded-xl">
                  + إضافة البراند
                </button>
              </div>
            </div>

            {brands.length === 0 ? (
              <div className="card p-12 text-center text-zinc-400 text-sm bg-white rounded-2xl border border-zinc-200">
                لا توجد ماركات معرفة.
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                {brands.map((b) => (
                  <div key={b.id} className="card p-3 bg-white border border-zinc-200 rounded-xl flex items-center justify-between shadow-2xs">
                    <span className="font-bold text-sm text-zinc-900 truncate">{b.name}</span>
                    <button
                      onClick={() => removeBrand(b.id)}
                      className="text-zinc-400 hover:text-rose-600 text-xs p-1 font-bold"
                      title="حذف البراند"
                    >
                      ✕
                    </button>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </main>

      {/* Category Edit Modal */}
      {editingCat && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4" dir="rtl">
          <div className="card p-6 w-full max-w-md bg-white rounded-2xl shadow-modal space-y-4">
            <h3 className="text-lg font-bold text-zinc-900 flex items-center gap-2 border-b border-zinc-100 pb-3">
              <span>✏️</span> تعديل بيانات التصنيف
            </h3>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-zinc-700 mb-1">الرمز / الأيقونة</label>
                <select
                  value={editIcon}
                  onChange={(e) => setEditIcon(e.target.value)}
                  className="select-field text-lg text-center"
                >
                  {DEFAULT_ICONS.map((ic) => (
                    <option key={ic} value={ic}>
                      {ic} {ic}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-zinc-700 mb-1">اسم التصنيف *</label>
                <input
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="input-field text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-zinc-700 mb-1">التصنيف الأب (الرئيسي)</label>
                <select
                  value={editParent}
                  onChange={(e) => setEditParent(e.target.value)}
                  className="select-field text-sm font-bold"
                >
                  <option value="">-- تصنيف رئيسي (بدون أب) --</option>
                  {mains
                    .filter((m) => m.id !== editingCat.id)
                    .map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.icon} {m.name}
                      </option>
                    ))}
                </select>
              </div>
            </div>

            <div className="flex gap-2 pt-2">
              <button
                onClick={handleSaveEditCategory}
                className="btn-primary flex-1 py-2.5 text-sm font-bold bg-zinc-950 hover:bg-zinc-900 text-white rounded-xl"
              >
                حفظ التعديلات
              </button>
              <button
                onClick={() => setEditingCat(null)}
                className="btn-secondary flex-1 py-2.5 text-sm font-bold rounded-xl"
              >
                إلغاء
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

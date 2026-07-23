import { useState, useEffect, useMemo } from 'react';
import { useSupplierStore, type Supplier, type SupplierTransaction } from '../stores/supplierStore';
import { CURRENCIES, formatCurrency, getExchangeRate } from '../lib/currency';
import { printHtmlContent } from '../lib/print';
import type { CurrencyCode } from '../types';

export function SupplierManager({ onBack }: { onBack: () => void }) {
  const {
    suppliers,
    selectedSupplierId,
    transactions,
    fetchSuppliers,
    fetchSupplierTransactions,
    addSupplier,
    updateSupplier,
    deleteSupplier,
    addTransaction,
    updateTransaction,
    deleteTransaction,
    setSelectedSupplierId,
  } = useSupplierStore();

  const [search, setSearch] = useState('');
  const [showSupplierModal, setShowSupplierModal] = useState(false);
  const [editingSupplier, setEditingSupplier] = useState<Supplier | null>(null);
  const [editingTx, setEditingTx] = useState<SupplierTransaction | null>(null);

  // Supplier form state
  const [supName, setSupName] = useState('');
  const [supPhone, setSupPhone] = useState('');
  const [supCompany, setSupCompany] = useState('');
  const [supNotes, setSupNotes] = useState('');
  const [supOpeningBal, setSupOpeningBal] = useState('0');

  // Transaction form modal state
  const [showTxModal, setShowTxModal] = useState(false);
  const [txType, setTxType] = useState<'invoice' | 'payment'>('payment');
  const [txDate, setTxDate] = useState(new Date().toISOString().slice(0, 10));
  const [txAmount, setTxAmount] = useState('');
  const [txCurrency, setTxCurrency] = useState<CurrencyCode>('EGP');
  const [txRate, setTxRate] = useState('1');
  const [txDesc, setTxDesc] = useState('');

  useEffect(() => {
    fetchSuppliers();
  }, []);

  useEffect(() => {
    if (selectedSupplierId) {
      fetchSupplierTransactions(selectedSupplierId);
    }
  }, [selectedSupplierId]);

  // Update exchange rate default when currency changes
  useEffect(() => {
    if (txCurrency === 'EGP') {
      setTxRate('1');
    } else {
      const defaultRate = getExchangeRate('EGP', txCurrency);
      setTxRate(defaultRate > 0 ? (1 / defaultRate).toFixed(2) : '48.5');
    }
  }, [txCurrency]);

  // Filtered suppliers
  const filteredSuppliers = useMemo(() => {
    return suppliers.filter((s) =>
      s.name.toLowerCase().includes(search.toLowerCase()) ||
      (s.phone && s.phone.includes(search)) ||
      (s.company && s.company.toLowerCase().includes(search.toLowerCase()))
    );
  }, [suppliers, search]);

  // Selected supplier details
  const selectedSupplier = useMemo(() => {
    return suppliers.find((s) => s.id === selectedSupplierId) || null;
  }, [suppliers, selectedSupplierId]);

  const activeTransactions = useMemo(() => {
    return selectedSupplierId ? (transactions[selectedSupplierId] || []) : [];
  }, [transactions, selectedSupplierId]);

  const activeMerchantBalance = useMemo(() => {
    if (!selectedSupplier) return 0;
    if (activeTransactions.length > 0) {
      const last = activeTransactions[activeTransactions.length - 1];
      if (last.running_balance !== undefined) {
        return last.running_balance;
      }
    }
    return selectedSupplier.current_balance ?? selectedSupplier.opening_balance;
  }, [selectedSupplier, activeTransactions]);

  // High-level analytics
  const analytics = useMemo(() => {
    let totalDebt = 0;
    let topSupplier: Supplier | null = null;
    let maxDebt = -Infinity;

    for (const s of suppliers) {
      const txs = transactions[s.id];
      let bal = s.current_balance ?? s.opening_balance;
      if (txs && txs.length > 0) {
        const last = txs[txs.length - 1];
        if (last.running_balance !== undefined) bal = last.running_balance;
      }
      if (bal > 0) totalDebt += bal;
      if (bal > maxDebt) {
        maxDebt = bal;
        topSupplier = s;
      }
    }

    return {
      totalDebt,
      supplierCount: suppliers.length,
      topSupplier: maxDebt > 0 ? topSupplier : null,
      maxDebt: maxDebt > 0 ? maxDebt : 0,
    };
  }, [suppliers, transactions]);

  // Open supplier modal for create/edit
  const handleOpenSupplierModal = (sup?: Supplier) => {
    if (sup) {
      setEditingSupplier(sup);
      setSupName(sup.name);
      setSupPhone(sup.phone || '');
      setSupCompany(sup.company || '');
      setSupNotes(sup.notes || '');
      setSupOpeningBal(String(sup.opening_balance || 0));
    } else {
      setEditingSupplier(null);
      setSupName('');
      setSupPhone('');
      setSupCompany('');
      setSupNotes('');
      setSupOpeningBal('0');
    }
    setShowSupplierModal(true);
  };

  const handleSaveSupplier = async () => {
    if (!supName.trim()) {
      alert('برجاء إدخال اسم التاجر/المورد.');
      return;
    }
    if (editingSupplier) {
      await updateSupplier(editingSupplier.id, {
        name: supName.trim(),
        phone: supPhone.trim(),
        company: supCompany.trim(),
        notes: supNotes.trim(),
        opening_balance: parseFloat(supOpeningBal) || 0,
      });
    } else {
      await addSupplier({
        name: supName.trim(),
        phone: supPhone.trim(),
        company: supCompany.trim(),
        notes: supNotes.trim(),
        opening_balance: parseFloat(supOpeningBal) || 0,
      });
    }
    setShowSupplierModal(false);
  };

  const handleOpenTxModal = (type: 'invoice' | 'payment') => {
    if (!selectedSupplierId) return;
    setEditingTx(null);
    setTxType(type);
    setTxDate(new Date().toISOString().slice(0, 10));
    setTxAmount('');
    setTxCurrency('EGP');
    setTxRate('1');
    setTxDesc(type === 'invoice' ? 'فاتورة مشتريات بضائع جديدة' : 'دفعة سداد نقدي/تحويل');
    setShowTxModal(true);
  };

  const handleOpenEditTxModal = (tx: any) => {
    setEditingTx(tx);
    setTxType(tx.type);
    setTxDate(tx.date);
    setTxAmount(tx.amount.toString());
    setTxCurrency(tx.currency);
    setTxRate(tx.exchange_rate.toString());
    setTxDesc(tx.description || '');
    setShowTxModal(true);
  };

  const handleSaveTx = async () => {
    if (!selectedSupplierId) return;
    const amt = parseFloat(txAmount);
    if (!amt || amt <= 0) {
      alert('برجاء إدخال مبلغ صحيح أكبر من الصفر.');
      return;
    }
    const rate = parseFloat(txRate) || 1;
    const egpAmount = amt * rate;

    if (editingTx) {
      await updateTransaction(editingTx.id, selectedSupplierId, {
        type: txType,
        date: txDate,
        amount: amt,
        currency: txCurrency,
        exchange_rate: rate,
        amount_egp: egpAmount,
        description: txDesc.trim() || (txType === 'invoice' ? 'فاتورة مشتريات' : 'دفعة مسددة'),
      });
    } else {
      await addTransaction({
        supplier_id: selectedSupplierId,
        type: txType,
        date: txDate,
        amount: amt,
        currency: txCurrency,
        exchange_rate: rate,
        amount_egp: egpAmount,
        description: txDesc.trim() || (txType === 'invoice' ? 'فاتورة مشتريات' : 'دفعة مسددة'),
      });
    }

    setShowTxModal(false);
    setEditingTx(null);
  };

  return (
    <div className="min-h-screen bg-zinc-50 flex flex-col" dir="rtl">
      {/* Header */}
      <header className="bg-white border-b border-zinc-200 px-6 py-4 flex items-center justify-between shrink-0 shadow-sm">
        <div className="flex items-center gap-3">
          <button onClick={onBack} className="btn-ghost text-sm px-3 py-1.5 flex items-center gap-1.5 font-bold">
            ← الرئيسية
          </button>
          <div className="h-6 w-px bg-zinc-200" />
          <h1 className="text-xl font-bold text-zinc-900 flex items-center gap-2">
            <span>🏭</span> إدارة الموردين والتجار والحسابات
          </h1>
        </div>
        <button
          onClick={() => handleOpenSupplierModal()}
          className="btn-primary py-2 px-4 text-sm font-bold bg-brand-600 hover:bg-brand-700 text-white rounded-xl shadow-sm flex items-center gap-2"
        >
          <span>+</span> إضافة تاجر جديد
        </button>
      </header>

      {/* Main Content Area */}
      <div className="flex-1 p-6 space-y-6 max-w-7xl mx-auto w-full">
        {/* Top Analytics Bar */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="card p-5 bg-gradient-to-br from-zinc-900 to-zinc-950 text-white rounded-2xl shadow-md border border-zinc-800">
            <div className="text-xs text-zinc-400 font-medium mb-1">إجمالي المديونيات للتجار</div>
            <div className="text-2xl font-bold text-rose-400 font-mono">
              {formatCurrency(analytics.totalDebt, 'EGP')}
            </div>
            <div className="text-[10px] text-zinc-500 mt-1">مجموع المبالغ المتبقية لجميع الموردين</div>
          </div>

          <div className="card p-5 bg-white rounded-2xl shadow-sm border border-zinc-200">
            <div className="text-xs text-zinc-500 font-medium mb-1">أكبر تاجر دائن</div>
            {analytics.topSupplier ? (
              <div>
                <div className="text-base font-bold text-zinc-900 truncate">{analytics.topSupplier.name}</div>
                <div className="text-sm font-bold text-rose-600 font-mono mt-0.5">
                  {formatCurrency(analytics.maxDebt, 'EGP')}
                </div>
              </div>
            ) : (
              <div className="text-sm text-zinc-400 font-medium">لا توجد مديونيات معلقة</div>
            )}
          </div>

          <div className="card p-5 bg-white rounded-2xl shadow-sm border border-zinc-200">
            <div className="text-xs text-zinc-500 font-medium mb-1">عدد التجار المسجلين</div>
            <div className="text-2xl font-bold text-zinc-900 font-mono">{analytics.supplierCount}</div>
            <div className="text-[10px] text-zinc-400 mt-1">تاجر ومورد معتمد</div>
          </div>

          <div className="card p-5 bg-white rounded-2xl shadow-sm border border-zinc-200">
            <div className="text-xs text-zinc-500 font-medium mb-1">حالة الحسابات والعملات</div>
            <div className="text-xs text-emerald-700 font-bold bg-emerald-50 px-2.5 py-1 rounded-lg inline-block mt-1">
              ✓ معالجة متعددة العملات (EGP, USD, EUR, GBP)
            </div>
          </div>
        </div>

        {/* Split Screen Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          {/* Right Column: Suppliers List (1/3) */}
          <div className="card bg-white rounded-2xl border border-zinc-200 p-4 shadow-sm flex flex-col h-[680px]">
            <div className="mb-3 space-y-2 shrink-0">
              <div className="flex items-center justify-between">
                <h2 className="font-bold text-zinc-900 text-sm">قائمة التجار ({filteredSuppliers.length})</h2>
              </div>
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="بحث باسم التاجر أو الشركة..."
                className="input-field text-xs py-2"
              />
            </div>

            <div className="flex-1 overflow-y-auto space-y-2 pr-1">
              {filteredSuppliers.length === 0 ? (
                <div className="text-center py-12 text-zinc-400 text-xs">لا يوجد تجار مطبقين</div>
              ) : (
                filteredSuppliers.map((s) => {
                  const isSelected = s.id === selectedSupplierId;
                  const txs = transactions[s.id];
                  let bal = s.current_balance ?? s.opening_balance;
                  if (txs && txs.length > 0) {
                    const last = txs[txs.length - 1];
                    if (last.running_balance !== undefined) bal = last.running_balance;
                  }

                  return (
                    <div
                      key={s.id}
                      onClick={() => setSelectedSupplierId(s.id)}
                      className={`p-3.5 rounded-xl border transition-all cursor-pointer ${
                        isSelected
                          ? 'border-brand-600 bg-brand-50/50 shadow-sm'
                          : 'border-zinc-150 hover:border-zinc-300 bg-white hover:bg-zinc-50/60'
                      }`}
                    >
                      <div className="flex justify-between items-start mb-1">
                        <span className="font-bold text-sm text-zinc-900">{s.name}</span>
                        <span
                          className={`text-[11px] font-bold font-mono px-2 py-0.5 rounded-lg ${
                            bal > 0
                              ? 'bg-rose-50 text-rose-700 border border-rose-200'
                              : bal < 0
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : 'bg-zinc-100 text-zinc-600'
                          }`}
                        >
                          {bal > 0 ? `متبقي له: ${formatCurrency(bal, 'EGP')}` : bal < 0 ? `فائض: ${formatCurrency(Math.abs(bal), 'EGP')}` : 'متزن 0 ج.م'}
                        </span>
                      </div>
                      {s.company && <div className="text-xs text-zinc-500 font-medium mb-0.5">{s.company}</div>}
                      {s.phone && <div className="text-[11px] text-zinc-400 font-mono">{s.phone}</div>}
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Left Column: Selected Supplier Detail & Ledger (2/3) */}
          <div className="lg:col-span-2 space-y-4">
            {selectedSupplier ? (
              <div id="supplier-ledger-printable" className="space-y-4">
                {/* Merchant Header Card */}
                <div className="card bg-white rounded-2xl border border-zinc-200 p-6 shadow-sm space-y-4">
                  <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-zinc-100 pb-4">
                    <div>
                      <div className="flex items-center gap-2">
                        <h2 className="text-2xl font-bold text-zinc-950">{selectedSupplier.name}</h2>
                        {selectedSupplier.company && (
                          <span className="text-xs bg-zinc-100 text-zinc-600 font-semibold px-2.5 py-1 rounded-lg">
                            {selectedSupplier.company}
                          </span>
                        )}
                      </div>
                      {selectedSupplier.phone && (
                        <p className="text-xs text-zinc-400 font-mono mt-1">هاتف: {selectedSupplier.phone}</p>
                      )}
                      {selectedSupplier.notes && (
                        <p className="text-xs text-zinc-500 mt-1 italic">ملاحظات: {selectedSupplier.notes}</p>
                      )}
                    </div>

                    <div className="text-left bg-zinc-900 text-white p-4 rounded-xl shadow-sm min-w-[200px]">
                      <div className="text-[11px] text-zinc-400 font-medium mb-0.5">المبلغ المتبقي له حالياً</div>
                      <div className="text-2xl font-bold text-rose-400 font-mono">
                        {formatCurrency(activeMerchantBalance, 'EGP')}
                      </div>
                    </div>
                  </div>

                  {/* Actions Bar */}
                  <div className="flex flex-wrap gap-2 pt-1 print:hidden">
                    <button
                      onClick={() => handleOpenTxModal('invoice')}
                      className="btn-primary py-2 px-3 text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white rounded-xl flex items-center gap-1.5"
                    >
                      <span>📦</span> + إضافة فاتورة مشتريات
                    </button>
                    <button
                      onClick={() => handleOpenTxModal('payment')}
                      className="btn-primary py-2 px-3 text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl flex items-center gap-1.5"
                    >
                      <span>💵</span> + إضافة دفعة مسددة للتاجر
                    </button>
                    <button
                      onClick={() => handleOpenSupplierModal(selectedSupplier)}
                      className="btn-secondary py-2 px-3 text-xs font-bold rounded-xl"
                    >
                      ✏️ تعديل البيانات
                    </button>
                     <button
                      onClick={() => {
                        const el = document.getElementById('supplier-ledger-printable');
                        if (el) {
                          printHtmlContent(`كشف حساب التاجر — ${selectedSupplier.name}`, el.innerHTML);
                        } else {
                          window.print();
                        }
                      }}
                      className="btn-secondary py-2 px-3 text-xs font-bold rounded-xl"
                    >
                      🖨️ طباعة كشف الحساب
                    </button>
                    <button
                      onClick={() => {
                        if (confirm(`هل أنت تأكد من رغبتك في حذف التجر "${selectedSupplier.name}" وسجل كشوف حساباته بالكامل؟`)) {
                          deleteSupplier(selectedSupplier.id);
                        }
                      }}
                      className="btn-ghost py-2 px-3 text-xs font-bold text-rose-600 hover:bg-rose-50 rounded-xl"
                    >
                      🗑️ حذف التاجر
                    </button>
                  </div>
                </div>

                {/* Ledger Transactions History Table */}
                <div className="card bg-white rounded-2xl border border-zinc-200 p-5 shadow-sm">
                  <div className="flex justify-between items-center mb-4">
                    <h3 className="font-bold text-zinc-900 text-base flex items-center gap-2">
                      <span>📜</span> كشف الحساب وسجل المعاملات
                    </h3>
                    <span className="text-xs text-zinc-400 font-mono">
                      الرصيد الافتتاحي: {formatCurrency(selectedSupplier.opening_balance, 'EGP')}
                    </span>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-xs text-right border-collapse">
                      <thead>
                        <tr className="border-b border-zinc-200 text-zinc-400 font-medium">
                          <th className="pb-2 text-right">التاريخ</th>
                          <th className="pb-2 text-right">نوع العملية</th>
                          <th className="pb-2 text-right">المبلغ بالعملة</th>
                          <th className="pb-2 text-right">سعر الصرف</th>
                          <th className="pb-2 text-right">القيمة بالمصري</th>
                          <th className="pb-2 text-right">البيان / التفاصيل</th>
                          <th className="pb-2 text-left font-bold text-zinc-900">الرصيد المتبقي بعدها</th>
                          <th className="pb-2 text-center print:hidden">إجراءات</th>
                        </tr>
                      </thead>
                      <tbody>
                        {activeTransactions.length === 0 ? (
                          <tr>
                            <td colSpan={8} className="text-center py-8 text-zinc-400">
                              لا توجد معاملات مسجلة بعد لهذا التاجر.
                            </td>
                          </tr>
                        ) : (
                          activeTransactions.map((tx) => (
                            <tr key={tx.id} className="border-b border-zinc-100 hover:bg-zinc-50/50">
                              <td className="py-3 font-mono font-medium text-zinc-700">{tx.date}</td>
                              <td className="py-3 font-bold whitespace-nowrap">
                                {tx.type === 'invoice' ? (
                                  <span className="text-rose-700 bg-rose-50 px-2.5 py-1 rounded-lg border border-rose-200 text-xs inline-block">
                                    + فاتورة
                                  </span>
                                ) : (
                                  <span className="text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200 text-xs inline-block">
                                    - دفعة
                                  </span>
                                )}
                              </td>
                              <td className="py-3 font-mono font-bold text-zinc-900">
                                {tx.amount.toFixed(2)} {tx.currency}
                              </td>
                              <td className="py-3 font-mono text-zinc-500">
                                {tx.currency === 'EGP' ? '1.00' : `${tx.exchange_rate.toFixed(2)} ج.م`}
                              </td>
                              <td className="py-3 font-mono font-bold text-zinc-950">
                                {formatCurrency(tx.amount_egp, 'EGP')}
                              </td>
                              <td className="py-3 text-zinc-600 max-w-[200px] truncate">
                                {tx.description || '—'}
                              </td>
                              <td className="py-3 text-left font-mono font-bold text-rose-600 text-sm">
                                {formatCurrency(tx.running_balance || 0, 'EGP')}
                              </td>
                               <td className="py-3 text-center print:hidden">
                                <div className="flex items-center justify-center gap-1">
                                  <button
                                    onClick={() => handleOpenEditTxModal(tx)}
                                    className="text-indigo-600 hover:text-indigo-800 text-xs px-2 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 font-bold transition-colors"
                                    title="تعديل هذه العملية الحسابية"
                                  >
                                    ✏️ تعديل
                                  </button>
                                  <button
                                    onClick={() => {
                                      if (confirm('هل أنت تأكد من رغبتك في حذف هذه العملية من كشف الحساب؟')) {
                                        deleteTransaction(tx.id, tx.supplier_id);
                                      }
                                    }}
                                    className="text-rose-600 hover:text-rose-800 text-xs px-2 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 font-bold transition-colors"
                                    title="حذف هذه العملية الحسابية"
                                  >
                                    🗑️ حذف
                                  </button>
                                </div>
                               </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            ) : (
              <div className="card bg-white rounded-2xl border border-zinc-200 p-12 text-center text-zinc-400 space-y-3 h-[680px] flex flex-col items-center justify-center">
                <div className="text-5xl mb-2">🏭</div>
                <h3 className="text-base font-bold text-zinc-700">اختر تاجراً من القائمة لاستعراض كشف حسابه</h3>
                <p className="text-xs text-zinc-400 max-w-sm">
                  يمكنك استعراض الفواتير، الدفوعات بالعملات المختلفة (دولار، يورو، مصري)، وتحديث الرصيد المتبقي له فورياً.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Modal 1: Add/Edit Supplier */}
      {showSupplierModal && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4" dir="rtl">
          <div className="card p-6 w-full max-w-md bg-white rounded-2xl shadow-modal space-y-4">
            <h3 className="text-lg font-bold text-zinc-900">
              {editingSupplier ? 'تعديل بيانات التاجر' : 'إضافة تاجر/مورد جديد'}
            </h3>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">اسم التاجر/المورد *</label>
                <input
                  type="text"
                  value={supName}
                  onChange={(e) => setSupName(e.target.value)}
                  placeholder="مثال: محمد النوبي"
                  className="input-field text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">اسم الشركة / المعرض</label>
                <input
                  type="text"
                  value={supCompany}
                  onChange={(e) => setSupCompany(e.target.value)}
                  placeholder="مثال: النوبي للجلود المستوردة"
                  className="input-field text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">رقم الهاتف</label>
                <input
                  type="text"
                  value={supPhone}
                  onChange={(e) => setSupPhone(e.target.value)}
                  placeholder="010XXXXXXXX"
                  className="input-field text-sm font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">الرصيد الافتتاحي المتبقي له (ج.م)</label>
                <input
                  type="number"
                  value={supOpeningBal}
                  onChange={(e) => setSupOpeningBal(e.target.value)}
                  placeholder="20000"
                  className="input-field text-sm font-mono text-rose-600 font-bold"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">ملاحظات إضافية</label>
                <textarea
                  value={supNotes}
                  onChange={(e) => setSupNotes(e.target.value)}
                  placeholder="تفاصيل المنتجات، شروط السداد..."
                  className="input-field text-xs h-20"
                />
              </div>
            </div>

            <div className="flex gap-2 pt-2">
              <button onClick={handleSaveSupplier} className="btn-primary flex-1 py-2 text-xs font-bold">
                حفظ
              </button>
              <button onClick={() => setShowSupplierModal(false)} className="btn-secondary flex-1 py-2 text-xs font-bold">
                إلغاء
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal 2: Add Transaction (Invoice or Payment) */}
      {showTxModal && selectedSupplier && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4" dir="rtl">
          <div className="card p-6 w-full max-w-md bg-white rounded-2xl shadow-modal space-y-4">
            <div className="flex justify-between items-center border-b border-zinc-100 pb-3">
              <h3 className="text-lg font-bold text-zinc-900">
                {editingTx
                  ? (txType === 'invoice' ? '✏️ تعديل بيانات فاتورة المشتريات' : '✏️ تعديل بيانات الدفعة المسددة')
                  : (txType === 'invoice' ? 'إضافة فاتورة مشتريات جديدة' : 'إضافة دفعة سداد للتاجر')}
              </h3>
              <span className="text-xs text-zinc-500 font-bold">{selectedSupplier.name}</span>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">تاريخ المعاملة</label>
                <input
                  type="date"
                  value={txDate}
                  onChange={(e) => setTxDate(e.target.value)}
                  className="input-field text-xs font-mono"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">العملة</label>
                  <select
                    value={txCurrency}
                    onChange={(e) => setTxCurrency(e.target.value as CurrencyCode)}
                    className="select-field text-xs font-bold"
                  >
                    {CURRENCIES.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">المبلغ بالعملة المختارة</label>
                  <input
                    type="number"
                    step="0.01"
                    value={txAmount}
                    onChange={(e) => setTxAmount(e.target.value)}
                    placeholder="مثال: 100"
                    className="input-field text-xs font-mono font-bold"
                  />
                </div>
              </div>

              {txCurrency !== 'EGP' && (
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">
                    سعر تحويل 1 {txCurrency} بالجنيه المصري (سعر الصرف)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={txRate}
                    onChange={(e) => setTxRate(e.target.value)}
                    className="input-field text-xs font-mono"
                  />
                </div>
              )}

              {/* Calculated EGP equivalent badge */}
              <div className="bg-zinc-50 p-3 rounded-xl border border-zinc-200 text-xs flex justify-between items-center">
                <span className="text-zinc-500 font-medium">المبلغ المعادل بالجنيه المصري:</span>
                <span className="font-bold font-mono text-base text-zinc-950">
                  {formatCurrency((parseFloat(txAmount) || 0) * (parseFloat(txRate) || 1), 'EGP')}
                </span>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">البيان / ملاحظات الفاتورة أو الدفعة</label>
                <input
                  type="text"
                  value={txDesc}
                  onChange={(e) => setTxDesc(e.target.value)}
                  placeholder="مثال: دفعة 100 دولار أو فاتورة بضاعة جديدة..."
                  className="input-field text-xs"
                />
              </div>
            </div>

            <div className="flex gap-2 pt-2">
              <button
                onClick={handleSaveTx}
                className={`btn-primary flex-1 py-2 text-xs font-bold ${
                  txType === 'invoice' ? 'bg-rose-600 hover:bg-rose-700' : 'bg-emerald-600 hover:bg-emerald-700'
                }`}
              >
                تأكيد وإضافة المعاملة
              </button>
              <button onClick={() => setShowTxModal(false)} className="btn-secondary flex-1 py-2 text-xs font-bold">
                إلغاء
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

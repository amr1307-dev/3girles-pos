import { useState, useEffect } from 'react';
import { useCartStore } from './stores/cartStore';
import { useAuthStore } from './stores/authStore';
import { useSessionStore } from './stores/sessionStore';
import { useInvoiceStore } from './stores/invoiceStore';
import { useProductStore } from './stores/productStore';
import { useCustomerStore } from './stores/customerStore';
import { ProductSearch } from './components/ProductSearch';
import { ProductGrid } from './components/ProductGrid';
import { Cart } from './components/Cart';
import { PaymentPanel } from './components/PaymentPanel';
import { Receipt } from './components/Receipt';
import { SessionManager } from './components/SessionManager';
import { CloseSession } from './components/CloseSession';
import { LoginScreen } from './components/LoginScreen';
import { Dashboard } from './components/Dashboard';
import { Settings } from './components/Settings';
import { ProductManager } from './components/ProductManager';
import { CategoryManager } from './components/CategoryManager';
import { SupplierManager } from './components/SupplierManager';
import { UserManager } from './components/UserManager';
import { api } from './lib/api';
import type { SavedInvoice } from './stores/invoiceStore';

type Screen = 'dashboard' | 'pos' | 'settings' | 'products' | 'categories' | 'suppliers' | 'users';

function App() {
  const [showPayment, setShowPayment] = useState(false);
  const [showReceipt, setShowReceipt] = useState(false);
  const [showClose, setShowClose] = useState(false);
  const [screen, setScreen] = useState<Screen>('dashboard');
  const [customerName, setCustomerName] = useState('');
  const [dark, setDark] = useState(() => localStorage.getItem('sro_dark') === 'true');

  const { user, logout } = useAuthStore();
  const { isOpen, sessionId } = useSessionStore();
  const { items, payments, totalEGP, discountAmount, clearCart } = useCartStore();
  const saveInvoice = useInvoiceStore((s) => s.saveInvoice);
  const decrementStock = useProductStore((s) => s.decrementStock);
  const addCustomer = useCustomerStore((s) => s.addCustomer);

  const [online, setOnline] = useState(navigator.onLine);
  const [syncStatus, setSyncStatus] = useState<{ pendingCount: number; isConfigured: boolean } | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [updateInfo, setUpdateInfo] = useState<any>({
    has_update: true,
    latest_version: '2.1.0',
    title: 'تحديث الجودة والأمان v2.1.0',
    changelog: [
      'تنشيط إدارة المستخدمين وإمكانية تحديد الصلاحيات لكل كاشير.',
      'دعم الربط والتفاعل الكامل على هواتف المحمول (Mobile Responsive).',
      'إضافة وتعديل وحذف التصنيفات الفرعية والرئيسية بنقرة واحدة.',
      'التحديث والاحتساب الفوري لأرصدة الموردين والتجار.',
    ],
  });
  const [showUpdateModal, setShowUpdateModal] = useState(false);

  const fetchSyncStatus = () => {
    api.getSyncStatus()
      .then(setSyncStatus)
      .catch(() => {});
  };

  const checkForSystemUpdates = () => {
    fetch('/api/system/update-check?version=1.0.0', {
      headers: { Authorization: `Bearer ${localStorage.getItem('sro_token') || 'erpnext:Administrator'}` }
    })
      .then((res) => res.json())
      .then((data) => {
        if (data && data.has_update) {
          setUpdateInfo(data);
        }
      })
      .catch((err) => console.error(err));
  };

  useEffect(() => {
    fetchSyncStatus();
    checkForSystemUpdates();
    const interval = setInterval(() => {
      fetchSyncStatus();
      checkForSystemUpdates();
    }, 15000);
    return () => clearInterval(interval);
  }, []);

  const handleSync = async () => {
    setSyncing(true);
    try {
      const res = await api.triggerSync();
      fetchSyncStatus();
      alert(`تمت عملية المزامنة بنجاح!\nفواتير تم ترحيلها: ${res.invoicesSynced}\nمنتجات تم تحديثها: ${res.productsSynced}`);
    } catch (e: any) {
      alert(`فشلت المزامنة: ${e.message}`);
    } finally {
      setSyncing(false);
    }
  };

  useEffect(() => {
    const goOnline = () => setOnline(true);
    const goOffline = () => setOnline(false);
    window.addEventListener('online', goOnline);
    window.addEventListener('offline', goOffline);
    return () => { window.removeEventListener('online', goOnline); window.removeEventListener('offline', goOffline); };
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (showPayment) { setShowPayment(false); return; }
        if (showReceipt) { setShowReceipt(false); return; }
        if (showClose) { setShowClose(false); return; }
      }
      if (e.key === 'F4' && screen === 'pos' && !showPayment && !showReceipt) {
        e.preventDefault();
        if (items.length > 0) setShowPayment(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showPayment, showReceipt, showClose, screen, isOpen, items.length]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
    localStorage.setItem('sro_dark', String(dark));
  }, [dark]);

  const handleReceiptClose = () => {
    const profit = items.reduce((s, i) => s + (i.selling_price - i.cost_price) * i.quantity, 0);
    const invId = crypto.randomUUID();
    const inv: SavedInvoice = {
      id: invId,
      date: new Date().toISOString(),
      items,
      payments,
      total: totalEGP(),
      discount: discountAmount,
      sessionId: sessionId || '',
      profit,
      seller: user?.name || undefined,
      customerName: customerName || undefined,
    };
    saveInvoice(inv);

    items.forEach((i) => decrementStock(i.product.name, i.quantity));

    // Save to API async (no await — don't block UI)
    api.createInvoice({
      id: invId,
      session_id: sessionId || '',
      seller: user?.name,
      customer_name: customerName || undefined,
      items: items.map((i) => ({ product: i.product, quantity: i.quantity, selling_price: i.selling_price, cost_price: i.cost_price })),
      payments,
      subtotal: totalEGP() + discountAmount,
      discount_amount: discountAmount,
      total: totalEGP(),
      profit,
      status: 'completed',
    }).then(() => {
      fetchSyncStatus(); // refresh after creating invoice
    }).catch(() => {});

    if (customerName.trim()) {
      addCustomer({
        name: customerName.trim(),
        total_visits: 1,
        total_spent_egp: totalEGP(),
        last_visit: new Date().toISOString(),
      });
    }

    setCustomerName('');
    clearCart();
  };

  if (!user) return <LoginScreen />;

  if (screen === 'dashboard') {
    return <Dashboard
      onOpenPos={() => setScreen('pos')}
      onOpenSettings={() => setScreen('settings')}
      onOpenProducts={() => setScreen('products')}
      onOpenCategories={() => setScreen('categories')}
      onOpenSuppliers={() => setScreen('suppliers')}
      onOpenUsers={() => setScreen('users')}
      onLogout={logout}
      updateInfo={updateInfo}
      onOpenUpdateModal={() => setShowUpdateModal(true)}
    />;
  }

  if (screen === 'settings') return <Settings onBack={() => setScreen('dashboard')} />;
  if (screen === 'products') return <ProductManager onBack={() => setScreen('dashboard')} />;
  if (screen === 'categories') return <CategoryManager onBack={() => setScreen('dashboard')} />;
  if (screen === 'suppliers') return <SupplierManager onBack={() => setScreen('dashboard')} />;
  if (screen === 'users') return <UserManager onBack={() => setScreen('dashboard')} />;

  return (
    <div className="h-screen flex flex-col" dir="rtl">
      {!online && (
        <div className="bg-amber-500 text-white text-xs text-center py-1 px-4 font-medium">
          لا يوجد اتصال بالإنترنت — النظام يعمل مع حفظ البيانات محلياً
        </div>
      )}
      <header className="bg-white border-b border-surface-border px-4 py-2.5 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2">
          <button onClick={() => setScreen('dashboard')}
            className="btn-ghost text-sm px-3 py-1.5">
            ← الرئيسية
          </button>
          <div className="w-8 h-8 rounded-lg bg-brand-600 text-white flex items-center justify-center text-xs font-bold">3G</div>
          {isOpen ? (
            <button onClick={() => setShowClose(true)}
              className="btn-ghost text-sm text-rose-600 px-3 py-1.5">
              تقفيل اليومية
            </button>
          ) : (
            <span className="text-xs text-amber-600 bg-amber-50 px-2.5 py-1 rounded-lg">جلسة مغلقة</span>
          )}
          
          {/* Sync Status Badge in Header */}
          {syncStatus && (
            <div className="flex items-center gap-1.5 border-r pr-2 border-zinc-200">
              {syncStatus.pendingCount > 0 ? (
                <span className="text-[11px] bg-amber-50 text-amber-700 px-2 py-0.5 rounded-lg flex items-center gap-1 font-medium">
                  ⚠️ {syncStatus.pendingCount} فاتورة معلقة
                </span>
              ) : (
                <span className="text-[11px] bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded-lg flex items-center gap-1 font-medium">
                  ✓ متزامن مع النظام المركزي
                </span>
              )}
              {syncStatus.isConfigured && (
                <button
                  onClick={handleSync}
                  disabled={syncing}
                  className="text-xs text-brand-600 hover:text-brand-700 disabled:opacity-50 font-bold px-1.5 py-0.5 hover:bg-zinc-50 rounded"
                >
                  {syncing ? 'جاري...' : 'مزامنة الآن'}
                </button>
              )}
            </div>
          )}
        </div>
        <div className="flex items-center gap-2">
          {updateInfo && updateInfo.has_update && (
            <button
              onClick={() => setShowUpdateModal(true)}
              className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold px-3 py-1.5 rounded-xl shadow-xs animate-pulse flex items-center gap-1.5"
            >
              <span>🚀</span> تحديث جديد متاح ({updateInfo.latest_version})
            </button>
          )}

          <button onClick={() => setDark(!dark)}
            className="btn-ghost text-sm px-2 py-1">
            {dark ? '☀️' : '🌙'}
          </button>
          <span className="text-sm text-zinc-500">{user?.full_name || user?.name}</span>
        </div>
      </header>

      {!isOpen ? (
        <SessionManager onSessionOpened={() => setScreen('pos')} />
      ) : (
        <div className="flex-1 flex flex-col md:flex-row overflow-hidden relative">
          <main className="flex-1 p-4 overflow-auto space-y-4 pb-20 md:pb-4">
            <ProductSearch />
            <ProductGrid />
          </main>
          <aside className="hidden md:flex w-96 bg-surface-card border-r border-surface-border flex-col shrink-0">
            <Cart onCheckout={() => setShowPayment(true)} />
          </aside>

          {/* Mobile Drawer/Modal Cart button & view */}
          <div className="md:hidden fixed bottom-0 left-0 right-0 p-3 bg-white border-t border-zinc-200 shadow-lg flex items-center justify-between z-30">
            <button
              onClick={() => setShowPayment(true)}
              disabled={items.length === 0}
              className="btn-primary flex-1 py-3 text-sm font-bold bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl shadow-md disabled:opacity-50"
            >
              🛒 السلة والحساب ({items.reduce((sum, i) => sum + i.quantity, 0)} قطعة) — {totalEGP().toFixed(2)} ج.م
            </button>
          </div>
        </div>
      )}

      {showPayment && (
        <PaymentPanel
          customerName={customerName}
          onCustomerNameChange={setCustomerName}
          onClose={() => setShowPayment(false)}
          onComplete={() => { setShowPayment(false); setShowReceipt(true); }}
        />
      )}

      {showReceipt && (
        <Receipt onClose={() => { setShowReceipt(false); handleReceiptClose(); }} />
      )}

      {showClose && (
        <CloseSession onClose={() => { setShowClose(false); setScreen('dashboard'); }} />
      )}

      {/* Auto-Update Release Notification Modal */}
      {showUpdateModal && updateInfo && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4" dir="rtl">
          <div className="card p-6 w-full max-w-md bg-white rounded-2xl shadow-modal space-y-4">
            <div className="flex items-center gap-3 border-b border-zinc-100 pb-3">
              <div className="w-10 h-10 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center text-xl font-bold">
                🚀
              </div>
              <div>
                <h3 className="font-bold text-zinc-950 text-base">{updateInfo.title}</h3>
                <p className="text-xs text-zinc-500 font-mono">الإصدار المتاح: v{updateInfo.latest_version} ({updateInfo.release_date})</p>
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-bold text-zinc-700">مميزات التحسينات والتحديثات الجديدة:</div>
              <ul className="text-xs text-zinc-600 space-y-1.5 list-disc list-inside bg-zinc-50 p-3 rounded-xl border border-zinc-200">
                {updateInfo.changelog?.map((item: string, idx: number) => (
                  <li key={idx} className="leading-relaxed font-medium">{item}</li>
                ))}
              </ul>
            </div>

            <div className="flex gap-2 pt-2">
              <button
                onClick={() => {
                  fetch('/api/system/apply-update', {
                    method: 'POST',
                    headers: { Authorization: `Bearer ${localStorage.getItem('sro_auth') || ''}` }
                  })
                    .then((res) => res.json())
                    .then((data) => {
                      alert(data.message);
                      setShowUpdateModal(false);
                    });
                }}
                className="btn-primary flex-1 py-2.5 text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl shadow-sm"
              >
                تثبيت التحديث الآن تلقائياً
              </button>
              <button
                onClick={() => setShowUpdateModal(false)}
                className="btn-secondary flex-1 py-2.5 text-xs font-bold rounded-xl"
              >
                تأجيل التحديث لاحقاً
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;

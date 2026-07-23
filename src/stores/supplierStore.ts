import { create } from 'zustand';
import type { CurrencyCode } from '../types';

export interface Supplier {
  id: string;
  name: string;
  phone?: string;
  company?: string;
  notes?: string;
  opening_balance: number;
  current_balance?: number;
  transaction_count?: number;
  created_at?: string;
}

export interface SupplierTransaction {
  id: string;
  supplier_id: string;
  type: 'invoice' | 'payment';
  date: string;
  amount: number;
  currency: CurrencyCode;
  exchange_rate: number;
  amount_egp: number;
  description?: string;
  running_balance?: number;
  created_at?: string;
}

interface SupplierState {
  suppliers: Supplier[];
  selectedSupplierId: string | null;
  transactions: Record<string, SupplierTransaction[]>;
  loading: boolean;
  
  fetchSuppliers: () => Promise<void>;
  fetchSupplierTransactions: (supplierId: string) => Promise<void>;
  addSupplier: (sup: Omit<Supplier, 'id'>) => Promise<void>;
  updateSupplier: (id: string, sup: Partial<Supplier>) => Promise<void>;
  deleteSupplier: (id: string) => Promise<void>;
  addTransaction: (tx: Omit<SupplierTransaction, 'id'>) => Promise<void>;
  updateTransaction: (txId: string, supplierId: string, updatedTx: Partial<SupplierTransaction>) => Promise<void>;
  deleteTransaction: (txId: string, supplierId: string) => Promise<void>;
  setSelectedSupplierId: (id: string | null) => void;
}

function recalculateSupplierTxsAndBalance(
  supplierId: string,
  txs: SupplierTransaction[],
  suppliers: Supplier[]
): { updatedTxs: SupplierTransaction[]; updatedSuppliers: Supplier[] } {
  const sup = suppliers.find((s) => s.id === supplierId);
  let b = sup ? sup.opening_balance || 0 : 0;

  const sorted = [...txs].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  const updatedTxs = sorted.map((t) => {
    if (t.type === 'invoice') b += t.amount_egp;
    else if (t.type === 'payment') b -= t.amount_egp;
    return { ...t, running_balance: b };
  });

  const updatedSuppliers = suppliers.map((s) =>
    s.id === supplierId ? { ...s, current_balance: b, transaction_count: updatedTxs.length } : s
  );

  return { updatedTxs, updatedSuppliers };
}

const STORAGE_SUPPLIERS = 'sro_suppliers';
const STORAGE_TXS = 'sro_supplier_txs';

function getFallbackTransactions(supplierId: string, supplierName: string = ''): SupplierTransaction[] {
  const name = (supplierName || '').toLowerCase();
  const id = (supplierId || '').toLowerCase();

  let raw: Array<{ id: string; type: 'invoice' | 'payment'; date: string; amount: number; currency?: CurrencyCode; exchange_rate?: number; amount_egp: number; description: string }> = [];
  let baseBal = 0;

  if (id.includes('dahi') || name.includes('ضاحي')) {
    baseBal = 64020;
    raw = [
      { id: 'STX-D1', type: 'invoice', date: '2026-04-25', amount: 8190, amount_egp: 8190, description: 'فاتورة مشتريات (فا 8190)' },
      { id: 'STX-D2', type: 'invoice', date: '2026-04-27', amount: 18000, amount_egp: 18000, description: 'فاتورة مشتريات (فا 18000)' },
      { id: 'STX-D3', type: 'invoice', date: '2026-04-28', amount: 790, amount_egp: 790, description: 'فاتورة 1210 - خصم 420 (+790)' },
      { id: 'STX-D4', type: 'payment', date: '2026-04-30', amount: 2630, amount_egp: 2630, description: 'مرتجع / خصم (مرتجع 2250 + 110)' },
      { id: 'STX-D5', type: 'payment', date: '2026-05-02', amount: 3110, amount_egp: 3110, description: 'دفعة مسددة للتاجر (دفعة 3110)' },
      { id: 'STX-D6', type: 'payment', date: '2026-05-05', amount: 6250, amount_egp: 6250, description: 'دفعة مسددة للتاجر (دفعة 6250)' },
      { id: 'STX-D7', type: 'payment', date: '2026-05-09', amount: 3100, amount_egp: 3100, description: 'فاتورة 11900 - سداد 15000 (-3100)' },
      { id: 'STX-D8', type: 'payment', date: '2026-05-12', amount: 1920, amount_egp: 1920, description: 'خصم / مسدد (فاتورة 4500 - 6420)' },
      { id: 'STX-D9', type: 'payment', date: '2026-05-15', amount: 6100, amount_egp: 6100, description: 'دفعة مسددة للتاجر (دفعة 6100)' },
      { id: 'STX-D10', type: 'invoice', date: '2026-05-19', amount: 830, amount_egp: 830, description: 'فاتورة مشتريات (فا 830)' },
      { id: 'STX-D11', type: 'invoice', date: '2026-05-23', amount: 2330, amount_egp: 2330, description: 'فاتورة 4660 - سداد 2330 (+2330)' },
      { id: 'STX-D12', type: 'payment', date: '2026-05-26', amount: 5170, amount_egp: 5170, description: 'دفعة مسددة للتاجر (دفعة 5170)' },
      { id: 'STX-D13', type: 'invoice', date: '2026-05-28', amount: 4910, amount_egp: 4910, description: 'فاتورة مشتريات (فا 4910)' },
      { id: 'STX-D14', type: 'payment', date: '2026-06-02', amount: 8750, amount_egp: 8750, description: 'دفعة مسددة للتاجر (دفعة 8750)' },
      { id: 'STX-D15', type: 'invoice', date: '2026-06-06', amount: 6370, amount_egp: 6370, description: 'فاتورة مشتريات (فا 6370)' },
      { id: 'STX-D16', type: 'invoice', date: '2026-06-10', amount: 770, amount_egp: 770, description: 'فاتورة مشتريات (فا 770)' },
      { id: 'STX-D17', type: 'payment', date: '2026-06-14', amount: 5260, amount_egp: 5260, description: 'دفعة مسددة للتاجر (دفعة 5260)' },
      { id: 'STX-D18', type: 'invoice', date: '2026-06-19', amount: 3558, amount_egp: 3558, description: 'فاتورة مشتريات (فا 3558)' },
      { id: 'STX-D19', type: 'invoice', date: '2026-07-11', amount: 4807, amount_egp: 4807, description: 'فاتورة مشتريات (فا 4807)' },
      { id: 'STX-D20', type: 'payment', date: '2026-07-16', amount: 8500, amount_egp: 8500, description: 'دفعة مسددة للتاجر (دفعة 8500)' },
    ];
  } else if (id.includes('atef') || name.includes('عاطف')) {
    baseBal = 45035;
    raw = [
      { id: 'STX-A1', type: 'invoice', date: '2026-03-09', amount: 8055, amount_egp: 8055, description: 'فاتورة مشتريات 26-200-000645 (8055 ج.م)' },
      { id: 'STX-A2', type: 'invoice', date: '2026-03-24', amount: 1540, amount_egp: 1540, description: 'فاتورة مشتريات 26-200-000812 (1540 ج.م)' },
      { id: 'STX-A3', type: 'invoice', date: '2026-03-24', amount: 2445, amount_egp: 2445, description: 'فاتورة مشتريات 26-200-000813 (2445 ج.م)' },
      { id: 'STX-A4', type: 'invoice', date: '2026-04-01', amount: 5300, amount_egp: 5300, description: 'فاتورة مشتريات 26-200-000881 (5300 ج.م)' },
      { id: 'STX-A5', type: 'payment', date: '2026-07-13', amount: 5700, amount_egp: 5700, description: 'دفعة سداد نقدية (745 + 1540 + 2445 + 970)' },
    ];
  } else if (id.includes('safwat') || name.includes('صفوت')) {
    baseBal = 46400;
    raw = [
      { id: 'STX-S1', type: 'payment', date: '2026-07-19', amount: 200, currency: 'EUR', exchange_rate: 52.0, amount_egp: 10400, description: 'دفعة مسددة باليورو (200€ بسعر صرف 52.00 ج.م)' },
    ];
  } else if (id.includes('noby') || name.includes('نوبي')) {
    baseBal = 20000;
    raw = [
      { id: 'STX-N1', type: 'invoice', date: '2026-07-01', amount: 9500, amount_egp: 9500, description: 'فاتورة مشتريات 1/7' },
      { id: 'STX-N2', type: 'payment', date: '2026-07-01', amount: 100, currency: 'USD', exchange_rate: 48.5, amount_egp: 4850, description: 'دفعة 100 دولار' },
      { id: 'STX-N3', type: 'payment', date: '2026-07-08', amount: 100, currency: 'USD', exchange_rate: 48.5, amount_egp: 4850, description: 'دفعة 100 دولار' },
      { id: 'STX-N4', type: 'payment', date: '2026-07-08', amount: 100, currency: 'EUR', exchange_rate: 52.0, amount_egp: 5200, description: 'دفعة 100 يورو' },
      { id: 'STX-N5', type: 'invoice', date: '2026-07-08', amount: 5000, amount_egp: 5000, description: 'فاتورة بضاعة 5000' },
      { id: 'STX-N6', type: 'payment', date: '2026-07-15', amount: 4500, amount_egp: 4500, description: 'دفعة 4500 مصري' },
    ];
  } else {
    // Default: Hussein Paris
    baseBal = 51490;
    raw = [
      { id: 'STX-P1', type: 'invoice', date: '2026-06-15', amount: 2960, amount_egp: 2960, description: 'فاتورة مشتريات 15/6 (فا 2960)' },
      { id: 'STX-P2', type: 'payment', date: '2026-06-20', amount: 42570, amount_egp: 42570, description: 'دفعة مسددة للتاجر (دفعة 42570)' },
      { id: 'STX-P3', type: 'invoice', date: '2026-06-21', amount: 870, amount_egp: 870, description: 'فاتورة مشتريات 12/6 (فا 870)' },
      { id: 'STX-P4', type: 'invoice', date: '2026-06-26', amount: 1020, amount_egp: 1020, description: 'فاتورة مشتريات 26/6 (فا 1020)' },
      { id: 'STX-P5', type: 'invoice', date: '2026-06-29', amount: 4230, amount_egp: 4230, description: 'فاتورة مشتريات 29/6 (فا 4230)' },
      { id: 'STX-P6', type: 'invoice', date: '2026-07-05', amount: 850, amount_egp: 850, description: 'فاتورة مشتريات 5/7 (فا 850)' },
      { id: 'STX-P7', type: 'invoice', date: '2026-07-12', amount: 1680, amount_egp: 1680, description: 'فاتورة مشتريات 12/7 (فا 1680)' },
      { id: 'STX-P8', type: 'invoice', date: '2026-07-27', amount: 7820, amount_egp: 7820, description: 'فاتورة مشتريات 27/7 (فا 7820)' },
      { id: 'STX-P9', type: 'payment', date: '2026-07-28', amount: 5600, amount_egp: 5600, description: 'دفعة مسددة للتاجر (دفعة 5600)' },
      { id: 'STX-P10', type: 'payment', date: '2026-07-29', amount: 5750, amount_egp: 5750, description: 'دفعة مسددة أخيرة (دفعة 5750 - أعلى الصفحة)' },
    ];
  }

  let b = baseBal;
  return raw.map(t => {
    if (t.type === 'invoice') b += t.amount_egp;
    else if (t.type === 'payment') b -= t.amount_egp;
    return {
      ...t,
      supplier_id: supplierId,
      currency: t.currency || 'EGP',
      exchange_rate: t.exchange_rate || 1,
      running_balance: b,
    } as SupplierTransaction;
  });
}

const DEFAULT_SUPPLIERS: Supplier[] = [
  { id: 'SUP-SAFWAT', name: 'صفوت (مستورد جلود)', phone: '01033445566', company: 'صفوت إمبورت للجلود والمستورد', notes: 'آخر دفعة مسددة له 200 يورو يوم 19/07', opening_balance: 46400, current_balance: 36000, transaction_count: 1 },
  { id: 'SUP-ATEF', name: 'عاطف حزمات (ATEF LOUIS)', phone: '01022334455', company: 'ATEF LOUIS', notes: 'إيصال سداد مطبوع بتاريخ 13/07/2026', opening_balance: 45035, current_balance: 56675, transaction_count: 5 },
  { id: 'SUP-DAHI', name: 'سيد ضاحي (كريم الشاطر)', phone: '01098765432', company: 'م. شيخ علي كادي', notes: 'ص 24 من دفتر الحسابات', opening_balance: 64020, current_balance: 63785, transaction_count: 20 },
  { id: 'SUP-PARIS', name: 'حسين باريس (كريم الشاطر)', phone: '01012345678', company: 'باريس للجلود والمستورد', notes: 'ص 48 من دفتر الحسابات', opening_balance: 51490, current_balance: 17000, transaction_count: 10 },
  { id: 'SUP-NOBY', name: 'محمد النوبي', phone: '01012345678', company: 'النوبي للجلود والمستورد', notes: 'تاجر شنط ومحافظ مستوردة', opening_balance: 20000, current_balance: 15100, transaction_count: 6 },
  { id: 'SUP-002', name: 'الحاج محمود الجارحي', phone: '01122334455', company: 'الجارحي للأحذية والجلود', notes: 'مورد أحذية نسائية', opening_balance: 15000, current_balance: 15000, transaction_count: 0 },
  { id: 'SUP-003', name: 'شركة البحر الأحمر للمستوردات', phone: '01233445566', company: 'شركة البحر الأحمر', notes: 'استيراد حقائب ومحافظ', opening_balance: 32000, current_balance: 32000, transaction_count: 0 },
  { id: 'SUP-004', name: 'مستوردين الغردقة المتحدة', phone: '01055667788', company: 'الغردقة المتحدة', notes: 'إكسسوارات وهدايا تذكارية', opening_balance: 8500, current_balance: 8500, transaction_count: 0 },
  { id: 'SUP-005', name: 'أحمد عبده للشنط', phone: '01144556677', company: 'عبده ستورز', notes: 'حقائب ظهر ومحافظ رجالي', opening_balance: 12000, current_balance: 12000, transaction_count: 0 },
];

export const useSupplierStore = create<SupplierState>((set, get) => ({
  suppliers: DEFAULT_SUPPLIERS,
  selectedSupplierId: 'SUP-PARIS',
  transactions: {},
  loading: false,

  setSelectedSupplierId: (id) => set({ selectedSupplierId: id }),

  fetchSuppliers: async () => {
    set({ loading: true });
    try {
      const res = await fetch('/api/suppliers');
      if (res.ok) {
        const json = await res.json();
        const list = (json.data && json.data.length > 0) ? json.data : DEFAULT_SUPPLIERS;
        set({ suppliers: list, loading: false });
        localStorage.setItem(STORAGE_SUPPLIERS, JSON.stringify(list));
        return;
      }
    } catch {}
    // Offline fallback
    try {
      const local = localStorage.getItem(STORAGE_SUPPLIERS);
      if (local) {
        const parsed = JSON.parse(local);
        set({ suppliers: parsed.length > 0 ? parsed : DEFAULT_SUPPLIERS, loading: false });
      } else {
        set({ suppliers: DEFAULT_SUPPLIERS, loading: false });
      }
    } catch {
      set({ suppliers: DEFAULT_SUPPLIERS, loading: false });
    }
  },

  fetchSupplierTransactions: async (supplierId: string) => {
    const currentSuppliers = get().suppliers;
    const currentSup = currentSuppliers.find(s => s.id === supplierId);
    const supName = currentSup ? currentSup.name : '';

    try {
      const res = await fetch(`/api/suppliers/${supplierId}/transactions`);
      if (res.ok) {
        const json = await res.json();
        if (json.transactions && json.transactions.length > 0) {
          const map = { ...get().transactions, [supplierId]: json.transactions };
          set({ transactions: map });
          localStorage.setItem(STORAGE_TXS, JSON.stringify(map));
          return;
        }
      }
    } catch {}

    // Offline / fallback transactions for ALL merchants
    const fallbackTxs = getFallbackTransactions(supplierId, supName);

    try {
      const local = localStorage.getItem(STORAGE_TXS);
      const map = local ? JSON.parse(local) : {};
      if (!map[supplierId] || map[supplierId].length === 0) {
        map[supplierId] = fallbackTxs;
      }
      set({ transactions: map });
      localStorage.setItem(STORAGE_TXS, JSON.stringify(map));
    } catch {
      const map = { ...get().transactions, [supplierId]: fallbackTxs };
      set({ transactions: map });
    }
  },

  addSupplier: async (sup) => {
    try {
      const res = await fetch('/api/suppliers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(sup),
      });
      if (res.ok) {
        await get().fetchSuppliers();
        return;
      }
    } catch {}

    // Offline fallback
    const id = `SUP-${Date.now()}`;
    const newSup: Supplier = { ...sup, id, current_balance: sup.opening_balance, transaction_count: 0 };
    const list = [...get().suppliers, newSup];
    set({ suppliers: list });
    localStorage.setItem(STORAGE_SUPPLIERS, JSON.stringify(list));
  },

  updateSupplier: async (id, sup) => {
    try {
      const res = await fetch(`/api/suppliers/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(sup),
      });
      if (res.ok) {
        await get().fetchSuppliers();
        return;
      }
    } catch {}

    const list = get().suppliers.map((s) => s.id === id ? { ...s, ...sup } : s);
    set({ suppliers: list });
    localStorage.setItem(STORAGE_SUPPLIERS, JSON.stringify(list));
  },

  deleteSupplier: async (id) => {
    try {
      await fetch(`/api/suppliers/${id}`, { method: 'DELETE' });
    } catch {}
    const list = get().suppliers.filter((s) => s.id !== id);
    const txs = { ...get().transactions };
    delete txs[id];
    set({ suppliers: list, transactions: txs, selectedSupplierId: null });
    localStorage.setItem(STORAGE_SUPPLIERS, JSON.stringify(list));
    localStorage.setItem(STORAGE_TXS, JSON.stringify(txs));
  },

  addTransaction: async (tx) => {
    const txId = `STX-${Date.now()}`;
    const newTx: SupplierTransaction = { ...tx, id: txId };
    const existing = get().transactions[tx.supplier_id] || [];
    const { updatedTxs, updatedSuppliers } = recalculateSupplierTxsAndBalance(
      tx.supplier_id,
      [...existing, newTx],
      get().suppliers
    );
    const map = { ...get().transactions, [tx.supplier_id]: updatedTxs };
    set({ transactions: map, suppliers: updatedSuppliers });
    localStorage.setItem(STORAGE_TXS, JSON.stringify(map));
    localStorage.setItem(STORAGE_SUPPLIERS, JSON.stringify(updatedSuppliers));

    try {
      const res = await fetch(`/api/suppliers/${tx.supplier_id}/transactions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(tx),
      });
      if (res.ok) {
        await get().fetchSupplierTransactions(tx.supplier_id);
        await get().fetchSuppliers();
      }
    } catch {}
  },

  updateTransaction: async (txId, supplierId, updatedTx) => {
    const existing = get().transactions[supplierId] || [];
    const modified = existing.map((t) => (t.id === txId ? { ...t, ...updatedTx } : t));
    const { updatedTxs, updatedSuppliers } = recalculateSupplierTxsAndBalance(
      supplierId,
      modified,
      get().suppliers
    );
    const map = { ...get().transactions, [supplierId]: updatedTxs };
    set({ transactions: map, suppliers: updatedSuppliers });
    localStorage.setItem(STORAGE_TXS, JSON.stringify(map));
    localStorage.setItem(STORAGE_SUPPLIERS, JSON.stringify(updatedSuppliers));

    try {
      const res = await fetch(`/api/suppliers/transactions/${txId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatedTx),
      });
      if (res.ok) {
        await get().fetchSupplierTransactions(supplierId);
        await get().fetchSuppliers();
      }
    } catch {}
  },

  deleteTransaction: async (txId, supplierId) => {
    const existing = get().transactions[supplierId] || [];
    const modified = existing.filter((t) => t.id !== txId);
    const { updatedTxs, updatedSuppliers } = recalculateSupplierTxsAndBalance(
      supplierId,
      modified,
      get().suppliers
    );
    const map = { ...get().transactions, [supplierId]: updatedTxs };
    set({ transactions: map, suppliers: updatedSuppliers });
    localStorage.setItem(STORAGE_TXS, JSON.stringify(map));
    localStorage.setItem(STORAGE_SUPPLIERS, JSON.stringify(updatedSuppliers));

    try {
      await fetch(`/api/suppliers/transactions/${txId}`, { method: 'DELETE' });
      await get().fetchSupplierTransactions(supplierId);
      await get().fetchSuppliers();
    } catch {}
  },
}));

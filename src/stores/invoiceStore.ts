import { create } from 'zustand';
import type { CartItem, Payment } from '../types';

export interface SavedInvoice {
  id: string;
  date: string;
  items: CartItem[];
  payments: Payment[];
  total: number;
  discount: number;
  profit?: number;
  customerName?: string;
  seller?: string;
  sessionId: string;
}

interface InvoiceState {
  invoices: SavedInvoice[];
  saveInvoice: (inv: SavedInvoice) => void;
  loadInvoices: () => SavedInvoice[];
}

const STORAGE_KEY = 'sro_invoices';

export const useInvoiceStore = create<InvoiceState>((set) => ({
  invoices: [],

  saveInvoice: (inv: SavedInvoice) => {
    set((s) => {
      const all = [...s.invoices, inv];
      localStorage.setItem(STORAGE_KEY, JSON.stringify(all));
      return { invoices: all };
    });
  },

  loadInvoices: () => {
    try {
      const data = localStorage.getItem(STORAGE_KEY);
      return data ? JSON.parse(data) : [];
    } catch { return []; }
  },
}));

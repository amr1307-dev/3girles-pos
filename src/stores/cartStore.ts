import { create } from 'zustand';
import type { CartItem, Payment, CurrencyCode } from '../types';
import { getExchangeRate } from '../lib/currency';

interface CartState {
  items: CartItem[];
  payments: Payment[];
  transactionCurrency: CurrencyCode;
  exchangeRate: number;
  discountAmount: number;
  notes: string;
  addItem: (item: CartItem) => void;
  removeItem: (id: string) => void;
  updateQuantity: (id: string, quantity: number) => void;
  updatePrice: (id: string, price: number) => void;
  addPayment: (payment: Payment) => void;
  clearCart: () => void;
  setCurrency: (currency: CurrencyCode) => void;
  setDiscount: (amount: number) => void;
  totalEGP: () => number;
  totalForeign: () => number;
  changeDue: () => number;
}

export const useCartStore = create<CartState>((set, get) => ({
  items: [],
  payments: [],
  transactionCurrency: 'EGP',
  exchangeRate: 1,
  discountAmount: 0,
  notes: '',

  addItem: (item: CartItem) => {
    set((state) => ({ items: [...state.items, item] }));
  },

  removeItem: (id: string) => {
    set((state) => ({ items: state.items.filter((i) => i.id !== id) }));
  },

  updateQuantity: (id: string, quantity: number) => {
    if (quantity <= 0) {
      get().removeItem(id);
      return;
    }
    set((state) => ({
      items: state.items.map((i) => (i.id === id ? { ...i, quantity } : i)),
    }));
  },

  updatePrice: (id: string, price: number) => {
    set((state) => ({
      items: state.items.map((i) => (i.id === id ? { ...i, selling_price: price } : i)),
    }));
  },

  addPayment: (payment: Payment) => {
    set((state) => ({ payments: [...state.payments, payment] }));
  },

  clearCart: () => set({ items: [], payments: [], discountAmount: 0, notes: '' }),

  setCurrency: (currency: CurrencyCode) => {
    const rate = getExchangeRate('EGP', currency);
    set({ transactionCurrency: currency, exchangeRate: rate });
  },

  setDiscount: (amount: number) => set({ discountAmount: amount }),

  totalEGP: () => {
    const state = get();
    const itemsTotal = state.items.reduce((sum, item) => {
      return sum + item.selling_price * item.quantity;
    }, 0);
    return itemsTotal - state.discountAmount;
  },

  totalForeign: () => {
    const state = get();
    return state.totalEGP() / state.exchangeRate;
  },

  changeDue: () => {
    const state = get();
    const totalPaid = state.payments.reduce((sum, p) => sum + p.amount_egp, 0);
    return totalPaid - state.totalEGP();
  },
}));

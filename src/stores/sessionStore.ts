import { create } from 'zustand';
import type { CurrencyCode } from '../types';

const STORAGE_KEY = 'sro_closing_balances';

interface SessionState {
  sessionId: string | null;
  isOpen: boolean;
  openingBalances: Partial<Record<CurrencyCode, number>>;
  openSession: (userId: string, locationId: string, balances: Partial<Record<CurrencyCode, number>>) => void;
  closeSession: (closingBalances: Partial<Record<CurrencyCode, number>>) => void;
  loadPreviousBalances: () => Partial<Record<CurrencyCode, number>>;
}

export const useSessionStore = create<SessionState>((set) => ({
  sessionId: null,
  isOpen: false,
  openingBalances: {},

  openSession: (_userId: string, _locationId: string, balances: Partial<Record<CurrencyCode, number>>) => {
    set({
      sessionId: crypto.randomUUID(),
      isOpen: true,
      openingBalances: balances,
    });
  },

  closeSession: (closingBalances: Partial<Record<CurrencyCode, number>>) => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(closingBalances));
    set({ sessionId: null, isOpen: false, openingBalances: {} });
  },

  loadPreviousBalances: () => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  },
}));

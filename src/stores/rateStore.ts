import { create } from 'zustand';
import type { CurrencyCode } from '../types';

const STORAGE_KEY = 'sro_rates';

interface RateState {
  rates: Record<CurrencyCode, number>;
  setRate: (currency: CurrencyCode, rate: number) => void;
  loadRates: () => Record<CurrencyCode, number>;
}

const DEFAULT_RATES: Record<CurrencyCode, number> = {
  EGP: 1,
  USD: 46,
  EUR: 50,
  GBP: 58,
};

function loadPersistedRates(): Record<CurrencyCode, number> {
  try {
    const data = localStorage.getItem(STORAGE_KEY);
    return data ? { ...DEFAULT_RATES, ...JSON.parse(data) } : { ...DEFAULT_RATES };
  } catch { return { ...DEFAULT_RATES }; }
}

export const useRateStore = create<RateState>((set) => ({
  rates: loadPersistedRates(),

  setRate: (currency, rate) => {
    set((s) => {
      const rates = { ...s.rates, [currency]: rate };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(rates));
      return { rates };
    });
  },

  loadRates: () => {
    const rates = loadPersistedRates();
    set({ rates });
    return rates;
  },
}));

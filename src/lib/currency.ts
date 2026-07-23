import type { CurrencyCode } from '../types';

const CACHE: { rates: Record<CurrencyCode, number> | null } = { rates: null };

function getRates(): Record<CurrencyCode, number> {
  if (!CACHE.rates) {
    try {
      const data = localStorage.getItem('sro_rates');
      CACHE.rates = data
        ? { EGP: 1, USD: 46, EUR: 50, GBP: 58, ...JSON.parse(data) }
        : { EGP: 1, USD: 46, EUR: 50, GBP: 58 };
    } catch {
      CACHE.rates = { EGP: 1, USD: 46, EUR: 50, GBP: 58 };
    }
  }
  return CACHE.rates!;
}

export function convertToEGP(amount: number, fromCurrency: CurrencyCode): number {
  if (fromCurrency === 'EGP') return amount;
  return amount * getRates()[fromCurrency];
}

export function convertFromEGP(amountEGP: number, toCurrency: CurrencyCode): number {
  if (toCurrency === 'EGP') return amountEGP;
  return amountEGP / getRates()[toCurrency];
}

export function formatCurrency(amount: number, currency: CurrencyCode): string {
  const symbols: Record<CurrencyCode, string> = {
    EGP: 'ج.م',
    EUR: '€',
    USD: '$',
    GBP: '£',
  };
  return `${amount.toFixed(2)} ${symbols[currency]}`;
}

export function getExchangeRate(from: CurrencyCode, to: CurrencyCode): number {
  if (from === to) return 1;
  const r = getRates();
  return r[from] / r[to];
}

export function invalidateRateCache() { CACHE.rates = null; }

export const CURRENCIES: CurrencyCode[] = ['EGP', 'EUR', 'USD', 'GBP'];

import { useState, useEffect } from 'react';
import { useSessionStore } from '../stores/sessionStore';
import { useAuthStore } from '../stores/authStore';

const CURRENCIES = ['EGP', 'USD', 'EUR', 'GBP'] as const;
const SYMBOLS: Record<string, string> = { EGP: 'ج.م', USD: '$', EUR: '€', GBP: '£' };
const NAMES: Record<string, string> = { EGP: 'جنيه مصري', USD: 'دولار أمريكي', EUR: 'يورو', GBP: 'جنيه إسترليني' };

export function SessionManager({ onSessionOpened }: { onSessionOpened?: () => void }) {
  const openSession = useSessionStore((s) => s.openSession);
  const loadPrevious = useSessionStore((s) => s.loadPreviousBalances);
  const user = useAuthStore((s) => s.user);
  const [balances, setBalances] = useState<Record<string, string>>({ EGP: '', USD: '', EUR: '', GBP: '' });

  useEffect(() => {
    const prev = loadPrevious();
    const filled: Record<string, string> = {};
    for (const c of CURRENCIES) {
      const v = prev[c];
      filled[c] = v != null && v > 0 ? String(v) : '0';
    }
    setBalances(filled);
  }, []);

  const handleOpen = () => {
    const parsed: Record<string, number> = {};
    for (const c of CURRENCIES) parsed[c] = parseFloat(balances[c]) || 0;
    openSession(user?.name || '', 'loc1', parsed);
    onSessionOpened?.();
  };

  const allZero = CURRENCIES.every((c) => (parseFloat(balances[c]) || 0) === 0);

  return (
    <div className="flex-1 flex items-center justify-center bg-gradient-to-br from-zinc-50 to-stone-100 p-4" dir="rtl">
      <div className="w-full max-w-sm">
        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-brand-600 text-white text-xl font-bold mb-3 shadow-lg shadow-brand-600/20">
            3G
          </div>
          <h2 className="text-xl font-bold text-zinc-900">3 Girles POS</h2>
          <p className="text-zinc-500 text-sm mt-0.5">مرحباً, {user?.full_name || user?.name}</p>
        </div>

        <div className="card p-5 space-y-4">
          <div>
            <div className="flex items-center gap-2 mb-3">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              <span className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">رصيد الخزنة الافتتاحي</span>
            </div>

            {CURRENCIES.map((c) => (
              <div key={c} className="flex items-center gap-3 mb-2.5 last:mb-0">
                <div className="w-12 h-12 rounded-xl bg-zinc-100 flex flex-col items-center justify-center shrink-0">
                  <span className="text-sm font-bold text-zinc-700">{SYMBOLS[c]}</span>
                </div>
                <div className="flex-1">
                  <div className="text-xs text-zinc-500 mb-0.5">{NAMES[c]}</div>
                  <input type="number" value={balances[c]}
                    onChange={(e) => setBalances({ ...balances, [c]: e.target.value })}
                    className="input-field" min="0" step="0.01" />
                </div>
              </div>
            ))}
          </div>

          <button onClick={handleOpen} disabled={allZero}
            className="btn-primary w-full disabled:opacity-40">
            فتح جلسة
          </button>
        </div>
      </div>
    </div>
  );
}

import { useState } from 'react';
import { useAuthStore } from '../stores/authStore';

export function LoginScreen() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const login = useAuthStore((s) => s.login);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(username, password);
    } catch {
      setError('خطأ في اسم المستخدم أو كلمة المرور');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-zinc-50 to-stone-100 p-4" dir="rtl">
      <div className="w-full max-w-sm">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-brand-600 text-white text-2xl font-bold mb-4 shadow-lg shadow-brand-600/20">
            3G
          </div>
          <h1 className="text-2xl font-bold text-zinc-900">3 Girles</h1>
          <p className="text-zinc-500 mt-1">نظام البيع الذكي</p>
        </div>

        {/* Card */}
        <form onSubmit={handleSubmit} className="card p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-zinc-700 mb-1.5">اسم المستخدم</label>
            <input type="text" value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="input-field" placeholder="أدخل اسم المستخدم" required />
          </div>
          <div>
            <label className="block text-sm font-medium text-zinc-700 mb-1.5">كلمة المرور</label>
            <input type="password" value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="input-field" placeholder="أدخل كلمة المرور" required />
          </div>

          {error && (
            <div className="bg-rose-50 text-rose-700 text-sm px-4 py-3 rounded-xl flex items-center gap-2">
              <span>⚠</span> {error}
            </div>
          )}

          <button type="submit" disabled={loading}
            className="btn-primary w-full text-base">
            {loading ? 'جاري تسجيل الدخول...' : 'دخول'}
          </button>
        </form>
      </div>
    </div>
  );
}

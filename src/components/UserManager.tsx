import { useState, useEffect } from 'react';
import { useAuthStore } from '../stores/authStore';

export interface UserPermissions {
  can_pos: boolean;
  can_products: boolean;
  can_categories: boolean;
  can_suppliers: boolean;
  can_reports: boolean;
  can_settings: boolean;
  can_users: boolean;
}

export interface UserRecord {
  id: string;
  username: string;
  full_name: string;
  role: 'admin' | 'cashier' | 'accountant';
  permissions?: UserPermissions | null;
  created_at?: string;
}

const DEFAULT_PERMISSIONS: UserPermissions = {
  can_pos: true,
  can_products: true,
  can_categories: true,
  can_suppliers: true,
  can_reports: false,
  can_settings: false,
  can_users: false,
};

const ADMIN_PERMISSIONS: UserPermissions = {
  can_pos: true,
  can_products: true,
  can_categories: true,
  can_suppliers: true,
  can_reports: true,
  can_settings: true,
  can_users: true,
};

export function UserManager({ onBack }: { onBack: () => void }) {
  const { user: currentUser } = useAuthStore();
  const [users, setUsers] = useState<UserRecord[]>([]);
  const [loading, setLoading] = useState(true);

  // Modal State
  const [showModal, setShowModal] = useState(false);
  const [editingUser, setEditingUser] = useState<UserRecord | null>(null);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [role, setRole] = useState<'admin' | 'cashier' | 'accountant'>('cashier');
  const [perms, setPerms] = useState<UserPermissions>(DEFAULT_PERMISSIONS);

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/auth/users', {
        headers: {
          Authorization: `Bearer ${localStorage.getItem('sro_auth') || ''}`,
        },
      });
      if (res.ok) {
        const json = await res.json();
        setUsers(json.data || []);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const handleOpenModal = (u?: UserRecord) => {
    if (u) {
      setEditingUser(u);
      setUsername(u.username);
      setPassword('');
      setFullName(u.full_name || '');
      setRole(u.role);
      setPerms(u.permissions || (u.role === 'admin' ? ADMIN_PERMISSIONS : DEFAULT_PERMISSIONS));
    } else {
      setEditingUser(null);
      setUsername('');
      setPassword('');
      setFullName('');
      setRole('cashier');
      setPerms(DEFAULT_PERMISSIONS);
    }
    setShowModal(true);
  };

  const handleSaveUser = async () => {
    if (!username.trim()) {
      alert('يرجى إدخال اسم الدخول / الكود');
      return;
    }
    if (!editingUser && !password.trim()) {
      alert('يرجى كتابة كلمة المرور للمستخدم الجديد');
      return;
    }

    const payload = {
      username: username.trim(),
      password: password ? password.trim() : undefined,
      full_name: fullName.trim() || username.trim(),
      role,
      permissions: role === 'admin' ? ADMIN_PERMISSIONS : perms,
    };

    try {
      const url = editingUser ? `/api/auth/users/${editingUser.id}` : '/api/auth/users';
      const method = editingUser ? 'PUT' : 'POST';
      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('sro_auth') || ''}`,
        },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        setShowModal(false);
        await fetchUsers();
      } else {
        const err = await res.json();
        alert(`فشل الحفظ: ${err.error || 'حدث خطأ غير متوقع'}`);
      }
    } catch (e: any) {
      alert(`خطأ: ${e.message}`);
    }
  };

  const handleDeleteUser = async (u: UserRecord) => {
    if (u.username === currentUser?.name || u.username === 'admin') {
      alert('لا يمكنك حذف حساب المدير الحالي المتصل به بالنظام!');
      return;
    }

    if (confirm(`هل أنت تأكد من رغبتك في حذف المستخدم "${u.full_name || u.username}" نهائياً من النظام؟`)) {
      try {
        const res = await fetch(`/api/auth/users/${u.id}`, {
          method: 'DELETE',
          headers: {
            Authorization: `Bearer ${localStorage.getItem('sro_auth') || ''}`,
          },
        });
        if (res.ok) {
          await fetchUsers();
        } else {
          alert('فشل عملية الحذف');
        }
      } catch (e: any) {
        alert(`خطأ: ${e.message}`);
      }
    }
  };

  return (
    <div className="min-h-screen bg-zinc-50" dir="rtl">
      {/* Header */}
      <header className="bg-white border-b border-zinc-200 px-6 py-4 flex items-center justify-between shadow-sm">
        <div className="flex items-center gap-3">
          <button onClick={onBack} className="btn-ghost text-sm px-3 py-1.5 font-bold flex items-center gap-1">
            ← الرئيسية
          </button>
          <div className="h-6 w-px bg-zinc-200" />
          <h1 className="font-bold text-zinc-900 text-lg flex items-center gap-2">
            <span>👤</span> إدارة المستخدمين والكاشير والصلاحيات
          </h1>
        </div>

        <button
          onClick={() => handleOpenModal()}
          className="btn-primary py-2 px-4 text-xs font-bold bg-zinc-950 hover:bg-zinc-900 text-white rounded-xl shadow-sm flex items-center gap-1.5"
        >
          <span>➕</span> إضافة مستخدم جديد
        </button>
      </header>

      <main className="max-w-5xl mx-auto p-6 space-y-6">
        {/* Analytics Header */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="card p-5 bg-white border border-zinc-200 rounded-2xl shadow-2xs">
            <div className="text-xs text-zinc-500 font-bold mb-1">إجمالي المستخدمين بالنظام</div>
            <div className="text-2xl font-bold text-zinc-950 font-mono">{users.length} مستخدمين</div>
          </div>

          <div className="card p-5 bg-white border border-zinc-200 rounded-2xl shadow-2xs">
            <div className="text-xs text-zinc-500 font-bold mb-1">مدراء النظام (Admins)</div>
            <div className="text-2xl font-bold text-indigo-600 font-mono">
              {users.filter((u) => u.role === 'admin').length} مدراء
            </div>
          </div>

          <div className="card p-5 bg-white border border-zinc-200 rounded-2xl shadow-2xs">
            <div className="text-xs text-zinc-500 font-bold mb-1">الكاشير والموظفين</div>
            <div className="text-2xl font-bold text-emerald-600 font-mono">
              {users.filter((u) => u.role !== 'admin').length} موظفين
            </div>
          </div>
        </div>

        {/* Users Table / Grid */}
        {loading ? (
          <div className="card p-12 text-center text-zinc-400 font-bold bg-white rounded-2xl border border-zinc-200">
            جاري تحميل قائمة المستخدمين...
          </div>
        ) : users.length === 0 ? (
          <div className="card p-12 text-center text-zinc-400 font-bold bg-white rounded-2xl border border-zinc-200">
            لا يوجد مستخدمون معرفون بالنظام.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {users.map((u) => {
              const isAdmin = u.role === 'admin';
              const p = u.permissions || (isAdmin ? ADMIN_PERMISSIONS : DEFAULT_PERMISSIONS);

              return (
                <div
                  key={u.id}
                  className="card p-5 bg-white border border-zinc-200 rounded-2xl shadow-sm space-y-4 hover:border-zinc-300 transition-all"
                >
                  <div className="flex items-center justify-between border-b border-zinc-100 pb-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-zinc-950 text-white font-bold flex items-center justify-center text-sm shadow-xs">
                        {isAdmin ? '👑' : '🧑‍💻'}
                      </div>
                      <div>
                        <h3 className="font-bold text-zinc-900 text-base">{u.full_name || u.username}</h3>
                        <p className="text-xs text-zinc-400 font-mono">اسم الدخول: @{u.username}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <span
                        className={`text-xs font-bold px-2.5 py-1 rounded-lg ${
                          isAdmin
                            ? 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                            : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        }`}
                      >
                        {isAdmin ? 'مدير نظام' : 'كاشير / موظف'}
                      </span>
                    </div>
                  </div>

                  {/* Permissions Badges */}
                  <div className="space-y-1.5">
                    <div className="text-xs font-bold text-zinc-500">الصلاحيات المتاحة للمستخدم:</div>
                    <div className="flex flex-wrap gap-1.5">
                      {p.can_pos && <span className="text-[11px] bg-zinc-100 text-zinc-700 px-2 py-0.5 rounded-md font-medium">🛒 مبيعات POS</span>}
                      {p.can_products && <span className="text-[11px] bg-zinc-100 text-zinc-700 px-2 py-0.5 rounded-md font-medium">📦 منتجات</span>}
                      {p.can_categories && <span className="text-[11px] bg-zinc-100 text-zinc-700 px-2 py-0.5 rounded-md font-medium">🏷️ تصنيفات</span>}
                      {p.can_suppliers && <span className="text-[11px] bg-zinc-100 text-zinc-700 px-2 py-0.5 rounded-md font-medium">🚚 موردين</span>}
                      {p.can_reports && <span className="text-[11px] bg-zinc-100 text-zinc-700 px-2 py-0.5 rounded-md font-medium">📊 تقارير</span>}
                      {p.can_settings && <span className="text-[11px] bg-zinc-100 text-zinc-700 px-2 py-0.5 rounded-md font-medium">⚙️ إعدادات</span>}
                      {p.can_users && <span className="text-[11px] bg-zinc-100 text-zinc-700 px-2 py-0.5 rounded-md font-medium">👤 مستخدمين</span>}
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center justify-end gap-2 pt-2 border-t border-zinc-100">
                    <button
                      onClick={() => handleOpenModal(u)}
                      className="btn-ghost py-1.5 px-3 text-xs font-bold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-lg"
                    >
                      ✏️ تعديل البيانات والصلاحيات
                    </button>
                    <button
                      onClick={() => handleDeleteUser(u)}
                      className="btn-ghost py-1.5 px-3 text-xs font-bold text-rose-700 bg-rose-50 hover:bg-rose-100 rounded-lg"
                    >
                      🗑️ حذف
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      {/* User Create/Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4" dir="rtl">
          <div className="card p-6 w-full max-w-lg bg-white rounded-2xl shadow-modal space-y-4 max-h-[90vh] overflow-y-auto">
            <h3 className="text-lg font-bold text-zinc-900 border-b border-zinc-100 pb-3 flex items-center gap-2">
              <span>👤</span> {editingUser ? 'تعديل بيانات وصلاحيات المستخدم' : 'إضافة مستخدم كاشير أو مدير جديد'}
            </h3>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-zinc-700 mb-1">اسم المستخدم الكامل *</label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="مثال: أحمد محمود"
                  className="input-field text-xs font-bold"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-zinc-700 mb-1">اسم الدخول / الكود *</label>
                  <input
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="مثال: ahmed"
                    className="input-field text-xs font-mono font-bold"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-zinc-700 mb-1">
                    كلمة المرور {editingUser && '(اتركها فارغة للتخطي)'}
                  </label>
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="input-field text-xs font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-zinc-700 mb-1">نوع الحساب / الدور الوظيفي</label>
                <select
                  value={role}
                  onChange={(e) => {
                    const r = e.target.value as any;
                    setRole(r);
                    if (r === 'admin') setPerms(ADMIN_PERMISSIONS);
                  }}
                  className="select-field text-xs font-bold"
                >
                  <option value="cashier">كاشير / موظف مبيعات</option>
                  <option value="admin">مدير نظام (كامل الصلاحيات)</option>
                  <option value="accountant">محاسب</option>
                </select>
              </div>

              {/* Granular Permissions Section */}
              {role !== 'admin' && (
                <div className="space-y-2 pt-2 border-t border-zinc-100">
                  <label className="block text-xs font-bold text-zinc-800 mb-1">
                    تخصيص صلاحيات الوصول المسموحة للموظف:
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 bg-zinc-50 p-3 rounded-xl border border-zinc-200">
                    <label className="flex items-center gap-2 text-xs font-bold text-zinc-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={perms.can_pos}
                        onChange={(e) => setPerms({ ...perms, can_pos: e.target.checked })}
                        className="rounded text-zinc-950 focus:ring-zinc-950"
                      />
                      <span>🛒 إجراء مبيعات POS</span>
                    </label>

                    <label className="flex items-center gap-2 text-xs font-bold text-zinc-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={perms.can_products}
                        onChange={(e) => setPerms({ ...perms, can_products: e.target.checked })}
                        className="rounded text-zinc-950 focus:ring-zinc-950"
                      />
                      <span>📦 إدارة المنتجات والأسعار</span>
                    </label>

                    <label className="flex items-center gap-2 text-xs font-bold text-zinc-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={perms.can_categories}
                        onChange={(e) => setPerms({ ...perms, can_categories: e.target.checked })}
                        className="rounded text-zinc-950 focus:ring-zinc-950"
                      />
                      <span>🏷️ إدارة التصنيفات</span>
                    </label>

                    <label className="flex items-center gap-2 text-xs font-bold text-zinc-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={perms.can_suppliers}
                        onChange={(e) => setPerms({ ...perms, can_suppliers: e.target.checked })}
                        className="rounded text-zinc-950 focus:ring-zinc-950"
                      />
                      <span>🚚 إدارة كشوفات الموردين</span>
                    </label>

                    <label className="flex items-center gap-2 text-xs font-bold text-zinc-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={perms.can_reports}
                        onChange={(e) => setPerms({ ...perms, can_reports: e.target.checked })}
                        className="rounded text-zinc-950 focus:ring-zinc-950"
                      />
                      <span>📊 عرض تقارير المبيعات الأرباح</span>
                    </label>

                    <label className="flex items-center gap-2 text-xs font-bold text-zinc-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={perms.can_settings}
                        onChange={(e) => setPerms({ ...perms, can_settings: e.target.checked })}
                        className="rounded text-zinc-950 focus:ring-zinc-950"
                      />
                      <span>⚙️ إعدادات الصرف والنظام</span>
                    </label>
                  </div>
                </div>
              )}
            </div>

            <div className="flex gap-2 pt-2">
              <button
                onClick={handleSaveUser}
                className="btn-primary flex-1 py-2.5 text-xs font-bold bg-zinc-950 hover:bg-zinc-900 text-white rounded-xl"
              >
                تأكيد وحفظ البيانات
              </button>
              <button
                onClick={() => setShowModal(false)}
                className="btn-secondary flex-1 py-2.5 text-xs font-bold rounded-xl"
              >
                إلغاء
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

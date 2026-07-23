interface BackupPayload {
  version: string;
  exportedAt: string;
  data: Record<string, unknown>;
}

const KEYS = ['sro_invoices', 'sro_customers', 'sro_stock', 'sro_rates', 'sro_closing_balances'];

export function exportBackup(): BackupPayload {
  const data: Record<string, unknown> = {};
  for (const key of KEYS) {
    try {
      const raw = localStorage.getItem(key);
      data[key] = raw ? JSON.parse(raw) : null;
    } catch { data[key] = null; }
  }
  return { version: '1', exportedAt: new Date().toISOString(), data };
}

export function downloadBackup() {
  const payload = exportBackup();
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `backup-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

export function importBackup(file: File): Promise<{ ok: true; date: string } | { ok: false; error: string }> {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const payload: BackupPayload = JSON.parse(reader.result as string);
        if (!payload.version || !payload.data) {
          resolve({ ok: false, error: 'ملف غير صالح' });
          return;
        }
        for (const key of KEYS) {
          if (payload.data[key] != null) {
            localStorage.setItem(key, JSON.stringify(payload.data[key]));
          }
        }
        resolve({ ok: true, date: payload.exportedAt });
      } catch {
        resolve({ ok: false, error: 'فشل قراءة الملف' });
      }
    };
    reader.onerror = () => resolve({ ok: false, error: 'خطأ في قراءة الملف' });
    reader.readAsText(file);
  });
}

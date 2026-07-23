export function validatePrice(v: number): string | null {
  if (isNaN(v)) return 'السعر يجب أن يكون رقماً';
  if (v < 0) return 'السعر لا يمكن أن يكون سالباً';
  if (v > 999999) return 'السعر كبير جداً';
  return null;
}

export function validateQuantity(v: number): string | null {
  if (isNaN(v) || !Number.isInteger(v)) return 'الكمية يجب أن تكون عدداً صحيحاً';
  if (v < 1) return 'الكمية يجب أن تكون 1 على الأقل';
  if (v > 9999) return 'الكمية كبيرة جداً';
  return null;
}

export function validateRequired(v: string, label: string): string | null {
  if (!v || !v.trim()) return `${label} مطلوب`;
  return null;
}

export function validatePaymentAmount(v: number): string | null {
  if (isNaN(v) || v <= 0) return 'المبلغ يجب أن يكون أكبر من صفر';
  if (v > 9999999) return 'المبلغ كبير جداً';
  return null;
}

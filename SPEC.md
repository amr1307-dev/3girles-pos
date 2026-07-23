# Smart Retail OS — MVP Completion Specification

**Version:** 1.0.0
**Status:** DRAFT

---

## 1. Context

### Background
نظام POS للمحلات التجارية في مصر (سياحي)، مبني بـ React + Zustand + Tailwind + localStorage.
الواجهة الأساسية شغالة (بيع، سلة، دفعات متعددة العملات، تقارير بسيطة).
لكن البيانات مش محمية، المالك مش هيعرف يتابع، والتجربة مش مستقرة.

### Users
- **صاحب المحل (Admin/Owner):** عايز يشوف أرباحه، يتحكم في الأسعار، يصدر تقارير، يضيف بائعين
- **الكاشير:** عايز يبيع بسرعة، يدخل عميل، يطبع إيصال

### Success Criteria
- النظام يقدر يشتغل يوم كامل بدون فقد بيانات
- المالك يقدر يصدر تقرير نهاية اليوم (طباعة/PDF)
- المالك يقدر يشوف أرباحه الشهرية
- الكاشير معندوش صلاحية تغيير الأسعار أو الصرف
- الـ Refund شغال

---

## 2. Functionality

### P0 — Must Have

| ID | Feature | Why |
|----|---------|-----|
| F01 | **Backup/Restore** — تصدير كل البيانات (فواتير، عملاء، مخزون، أرصدة، أسعار صرف) إلى ملف JSON واحد، واستيراده | لو تغير الجهاز أو مسح الكاش، البيانات تتعمل restore |
| F02 | **User Roles** — Admin (كل حاجة) vs Cashier (بيع فقط، ميقدرش يغير أسعار ولا يشوف الأرباح) | الأمان — الكاشير ميدخلش في الأرباح |
| F03 | **Refunds/Returns** — إرجاع فاتورة كاملة أو صنف منها، مع تسجيل الحركة والمخزون | العميل ممكن يرجع حاجة |
| F04 | **Day-end Report** — تقرير PDF مطبوع: الأرصدة، المبيعات، المصروفات، المسحوبات، الأرباح | المالك عايز يتسلم تقرير في إيده كل يوم |
| F05 | **Date Range Filter** — التقارير تختار من/إلى تاريخ بدل النهارده فقط | عشان التقارير الشهرية والسنوية |

### P1 — Should Have

| ID | Feature | Why |
|----|---------|-----|
| F06 | **Loading/Skeleton States** — أثناء تحميل المنتجات والفواتير | المستخدم ميشوفش شاشة بيضا |
| F07 | **Confirmation Dialogs** — قبل التقفيل، الحذف، الإرجاع، تغيير السعر | منع الأخطاء |
| F08 | **Input Validation** — مينفعش سعر سالب، كمية صفر، مبلغ صفر، تاريخ مستقبلي | سلامة البيانات |
| F09 | **Seller Tracking** — كل بائع وحركته (الفواتير اللي عاملها، المبيعات) | العمولات والحوافز |
| F10 | **Sales by Product Report** — إيه الأصناف الأكثر مبيعاً، إيه الواقف | قرارات الشراء |

### P2 — Nice to Have

| ID | Feature |
|----|---------|
| F11 | Keyboard shortcuts (F2=بيع, Esc=خروج) |
| F12 | Expense categories (إيجار، رواتب، منافع، مشتريات) |
| F13 | Purchase orders (تسجيل مشتريات من الموردين) |
| F14 | Offline indicator + auto-save drafts |

### P3 — Will NOT Have (Now)

- طباعة 80mm عبر Bluetooth
- Multi-device sync (real-time)
- السحابة (ERPNext sync الحالي كافي)
- نقاط البيع الماسحة

---

## 3. User Interactions

### Flow 1: Day Operation
1. يسجل الدخول (كاشير → واجهة بيع / أدمن → Dashboard)
2. الكاشير: يفتح جلسة ← يبيع ← يقفل اليومية
3. الأدمن: يشوف التقارير ← يصدر تقرير اليوم ← يصدر CSV/تقرير PDF
4. التقفيل: المبلغ المتوقع يظهر ← لو ظبط يضغط تأكيد ← ويترحل لليوم الجديد

### Flow 2: Refund
1. يدخل التقارير (أو واجهة البيع) ← يختار فاتورة
2. يضغط "إرجاع"
3. تأكيد: "هل تريد إرجاع هذه الفاتورة؟ (قيمتها X)"
4. يوافق ← الفاتورة تتوسم returned ← المخزون يرجع ← المبلغ يرجع للصندوق

### Flow 3: Backup
1. Dashboard ← الإعدادات ← نسخ احتياطي
2. يضغط "تصدير" ← ينزل ملف JSON باسم `backup-2026-06-26.json`
3. للاستيراد: يضغط "استيراد" ← يختار ملف ← تأكيد ← كل البيانات تتحل محل القديمة

---

## 4. Data Model (New/Modified)

### User (modified)
| Field | Type | Notes |
|-------|------|-------|
| role | `'admin' \| 'cashier'` | جديد — يحدد الصلاحيات |

### Invoice (modified)  
| Field | Type | Notes |
|-------|------|-------|
| status | `'completed' \| 'returned'` | جديد — للـ refund |
| returnedAt | string? | وقت الإرجاع |

### Backup File Schema
```json
{
  "version": "1",
  "exportedAt": "ISO string",
  "data": {
    "invoices": [...],
    "customers": [...],
    "stock": {...},
    "rates": {...},
    "closingBalances": {...}
  }
}
```

---

## 5. Technical Approach

### Stack (current, no changes)
- React 18 + TypeScript + Vite
- Zustand (state management)
- Tailwind CSS 3
- localStorage (persistence)
- ERPNext API (products)

### Key Decisions
| Decision | Rationale |
|----------|-----------|
| localStorage (وليس IndexedDB) | أبسط، شغال، وكل البيانات < 5MB للمشروع ده. الـ backup يعوض. |
| JSON export بدل PDF | أبسط وأسرع. ممكن بعد كده إضافة طباعة HTML. |
| User roles في localStorage | مش مثالي أمنياً، لكن للمشروع الصغير ده كافي. السيرفر هو اللي هيمنع. |

### Architecture Changes
```
src/
  stores/
    authStore.ts → إضافة role + صلاحيات
  components/
    BackupManager.tsx   (جديد) → تصدير/استيراد
    RefundModal.tsx     (جديد) → إرجاع فاتورة
    DayEndReport.tsx    (جديد) → تقرير PDF للطباعة
  lib/
    backup.ts           (جديد) → منطق التصدير/الاستيراد
    validation.ts       (جديد) → دوال التحقق
```

---

## 6. Edge Cases & Error Handling

| Scenario | Behavior |
|----------|----------|
| ملف الاستيراد فاسد | رفض + رسالة خطأ |
| استيراد لبيانات موجودة | استبدال كلي (تحذير أولاً) |
| Refund لفاتورة مرتجعة أصلاً | منع + رسالة "الفاتورة مرتجعة بالفعل" |
| Refund بعد تقفيل اليومية | الفاتورة بتتوسم returned بس المخزون يرجع — المبلغ في التقرير يتعدل |
| الكاشير يحاول يشوف التقارير | إخفاء زر التقارير + توجيه مباشر للـ POS |
| localStorage ممتلئ | رسالة + backup يدوي |

---

## 7. Testing Strategy

| Component | Check |
|-----------|-------|
| BackupManager | تصدير → استيراد → كل البيانات متطابقة |
| RefundModal | إرجاع ← المخزون زاد ← حالة الفاتورة returned |
| User Roles | الكاشير ميقدرش يفتح صفحة الإعدادات أو يشوف الأرباح |
| DayEndReport | الأرقام تطابق المبيعات + المصروفات |
| Validation | سعر سالب مرفوض، كمية 0 مرفوضة |

---

## Change Log
| Version | Date | Changes |
|---------|------|---------|
| 1.0.0 | 2026-06-26 | Initial spec |

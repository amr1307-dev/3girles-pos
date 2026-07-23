import { create } from 'zustand';

export interface Category {
  id: string;
  name: string;
  parentId: string | null;
  icon: string;
}

export interface Brand {
  id: string;
  name: string;
}

const CAT_KEY = 'sro_categories';
const BRAND_KEY = 'sro_brands';

function load<T>(key: string, fallback: T[]): T[] {
  try { return JSON.parse(localStorage.getItem(key) || '[]'); } catch { return fallback; }
}
function save<T>(key: string, data: T[]) { localStorage.setItem(key, JSON.stringify(data)); }

const PRODUCT_TYPES = [
  { id: 'type-mixed', name: 'منتجات متنوعة', icon: '📦' },
  { id: 'type-cross', name: 'كروس', icon: '👜' },
  { id: 'type-bag-med', name: 'شنطة وسط', icon: '👝' },
  { id: 'type-handbag', name: 'هاندباج', icon: '👛' },
  { id: 'type-backpack', name: 'شنطة ظهر', icon: '🎒' },
  { id: 'type-belt', name: 'حزام', icon: '🔗' },
  { id: 'type-wallet', name: 'محفظة', icon: '👛' },
  { id: 'type-pouch', name: 'بوك', icon: '📦' },
  { id: 'type-cardholder', name: 'كارد هولدر', icon: '💳' },
  { id: 'type-shoes', name: 'أحذية', icon: '👞' },
  { id: 'type-slippers-l', name: 'شباشب جلد', icon: '🩴' },
  { id: 'type-slippers-w', name: 'شباشب حريمي', icon: '👡' },
];

const BAG_TYPES = [
  { id: 'bag-lrg', name: 'شنطة كبيرة', icon: '👜' },
  { id: 'bag-cross', name: 'كروس', icon: '👜' },
  { id: 'bag-med', name: 'شنطة وسط', icon: '👝' },
  { id: 'bag-handbag', name: 'هاندباج', icon: '👛' },
  { id: 'bag-backpack', name: 'شنطة ظهر', icon: '🎒' },
  { id: 'bag-clutch', name: 'كلاتش', icon: '👛' },
  { id: 'bag-tote', name: 'توت', icon: '👜' },
];

const DEFAULT_CATS: Category[] = [
  // — Root: Product types (direct access) —
  ...PRODUCT_TYPES.map((t) => ({ id: t.id, name: t.name, parentId: null, icon: t.icon })),

  // — Root: Bag source categories —
  { id: 'src-imp', name: 'شنط مستورد', parentId: null, icon: '🌍' },
  { id: 'src-half', name: 'شنط نصف مستورد', parentId: null, icon: '🌏' },
  { id: 'src-egy', name: 'شنط مصري', parentId: null, icon: '🇪🇬' },

  // — Bag types under كل مصدر —
  ...BAG_TYPES.map((t) => ({ id: `imp-${t.id}`, name: t.name, parentId: 'src-imp', icon: t.icon })),
  ...BAG_TYPES.map((t) => ({ id: `half-${t.id}`, name: t.name, parentId: 'src-half', icon: t.icon })),
  ...BAG_TYPES.map((t) => ({ id: `egy-${t.id}`, name: t.name, parentId: 'src-egy', icon: t.icon })),

  // — Root: Leather section —
  { id: 'leather', name: 'جلد طبيعي', parentId: null, icon: '🧶' },
  { id: 'leather-cow', name: 'جلد بقري', parentId: 'leather', icon: '🐄' },
  { id: 'leather-camel', name: 'جلد جمل', parentId: 'leather', icon: '🐪' },

  // — Product types under جلد بقري —
  ...PRODUCT_TYPES.map((t) => ({ id: `cow-${t.id}`, name: t.name, parentId: 'leather-cow', icon: t.icon })),

  // — Product types under جلد جمل —
  ...PRODUCT_TYPES.map((t) => ({ id: `cml-${t.id}`, name: t.name, parentId: 'leather-camel', icon: t.icon })),
];

export function seedCategories() {
  const existing = localStorage.getItem(CAT_KEY);
  if (!existing) { save(CAT_KEY, DEFAULT_CATS); return; }
  try {
    const cats = JSON.parse(existing);
    // Reset if missing the new bag-source categories
    if (!cats.some((c: { id: string }) => c.id === 'src-imp')) {
      save(CAT_KEY, DEFAULT_CATS);
    }
  } catch { save(CAT_KEY, DEFAULT_CATS); }
}

const DEFAULT_BRANDS = [
  { id: 'Coach', name: 'Coach' },
  { id: 'Dior', name: 'Dior' },
  { id: 'Fendi', name: 'Fendi' },
  { id: 'Goyard', name: 'Goyard' },
  { id: 'Gucci', name: 'Gucci' },
  { id: 'Hermes Co.', name: 'Hermes Co.' },
  { id: 'Karl Lagerfeld', name: 'Karl Lagerfeld' },
  { id: 'Louis Vuitton', name: 'Louis Vuitton' },
  { id: 'Marc Jacobs', name: 'Marc Jacobs' },
  { id: 'Michael Kors', name: 'Michael Kors' },
  { id: 'Miu Miu', name: 'Miu Miu' },
  { id: 'Prada', name: 'Prada' },
  { id: 'Tommy Hilfiger', name: 'Tommy Hilfiger' },
  { id: 'YSL', name: 'YSL' },
  { id: 'صناعة يدوية مصري', name: 'صناعة يدوية مصري' }
];

export function seedBrands() {
  const existing = localStorage.getItem(BRAND_KEY);
  if (!existing || JSON.parse(existing).length === 0) {
    save(BRAND_KEY, DEFAULT_BRANDS);
  }
}

// Run seeds immediately — before store initializes
seedCategories();
seedBrands();

interface CategoryState {
  categories: Category[];
  brands: Brand[];
  fetchCategories: () => Promise<void>;
  addCategory: (c: Category) => Promise<void>;
  updateCategory: (id: string, data: Partial<Category>) => Promise<void>;
  removeCategory: (id: string) => Promise<void>;
  addBrand: (b: Brand) => void;
  removeBrand: (id: string) => void;
}

export const useCategoryStore = create<CategoryState>((set, get) => ({
  categories: load(CAT_KEY, []),
  brands: load(BRAND_KEY, []),

  fetchCategories: async () => {
    try {
      const res = await fetch('/api/categories');
      if (res.ok) {
        const json = await res.json();
        if (json.data && Array.isArray(json.data) && json.data.length > 0) {
          save(CAT_KEY, json.data);
          set({ categories: json.data });
          return;
        }
      }
    } catch {}
  },

  addCategory: async (c) => {
    const categories = [...get().categories, c];
    save(CAT_KEY, categories);
    set({ categories });
    try {
      await fetch('/api/categories', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(c),
      });
      await get().fetchCategories();
    } catch {}
  },
  updateCategory: async (id, data) => {
    const categories = get().categories.map((c) => (c.id === id ? { ...c, ...data } : c));
    save(CAT_KEY, categories);
    set({ categories });
    try {
      await fetch(`/api/categories/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      await get().fetchCategories();
    } catch {}
  },
  removeCategory: async (id) => {
    let categories = get().categories.filter((c) => c.id !== id && c.parentId !== id);
    save(CAT_KEY, categories);
    set({ categories });
    try {
      await fetch(`/api/categories/${id}`, { method: 'DELETE' });
      await get().fetchCategories();
    } catch {}
  },
  addBrand: (b) => {
    const brands = [...get().brands, b];
    save(BRAND_KEY, brands);
    set({ brands });
  },
  removeBrand: (id) => {
    const brands = get().brands.filter((b) => b.id !== id);
    save(BRAND_KEY, brands);
    set({ brands });
  },
}));

import { create } from 'zustand';
import { api } from '../lib/api';
import type { Product } from '../types';

const STORAGE_KEY = 'sro_stock';

interface ProductState {
  products: Product[];
  productMap: Record<string, Product>;
  localProducts: Product[];
  stock: Record<string, number>;
  loading: boolean;
  setProducts: (products: Product[]) => void;
  addLocalProduct: (p: Product) => void;
  updateLocalProduct: (name: string, p: Product) => void;
  deleteLocalProduct: (name: string) => void;
  decrementStock: (productName: string, qty: number) => void;
  setStock: (productName: string, qty: number) => void;
  fetchProducts: () => Promise<void>;
  loadStock: () => void;
}

export const useProductStore = create<ProductState>((set, get) => ({
  products: [],
  productMap: {},
  localProducts: [],
  stock: {},
  loading: false,

  setProducts: (products) => set({ products, productMap: Object.fromEntries(products.map((p) => [p.name, p])) }),

  addLocalProduct: async (p) => {
    const list = [...get().localProducts, p];
    localStorage.setItem('sro_local_products', JSON.stringify(list));
    set({ localProducts: list });
    try {
      await api.createProduct({
        name: p.name, name_ar: p.item_name, barcode: p.barcode || p.name,
        price: p.standard_rate || 0, cost_price: p.cost_price || 0,
        category_id: p.categoryId, brand_id: p.brandId, description: p.description,
      });
    } catch {}
  },

  updateLocalProduct: async (name, p) => {
    const list = get().localProducts.map((x) => x.name === name ? p : x);
    localStorage.setItem('sro_local_products', JSON.stringify(list));
    set({ localProducts: list });
    try {
      await api.updateProduct(name, {
        name_ar: p.item_name, name: p.name, barcode: p.barcode || p.name,
        price: p.standard_rate || 0, cost_price: p.cost_price || 0,
        category_id: p.categoryId, brand_id: p.brandId, description: p.description,
      });
    } catch {}
  },

  deleteLocalProduct: async (name) => {
    const list = get().localProducts.filter((x) => x.name !== name);
    localStorage.setItem('sro_local_products', JSON.stringify(list));
    set({ localProducts: list });
    try { await api.deleteProduct(name); } catch {}
  },

  decrementStock: (productName, qty) => {
    const stock = { ...get().stock };
    stock[productName] = Math.max(0, (stock[productName] || 0) - qty);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(stock));
    set({ stock });
  },

  setStock: (productName, qty) => {
    const stock = { ...get().stock, [productName]: qty };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(stock));
    set({ stock });
  },

  loadStock: () => {
    try {
      const data = localStorage.getItem(STORAGE_KEY);
      if (data) set({ stock: JSON.parse(data) });
    } catch {}
  },

  fetchProducts: async () => {
    set({ loading: true });
    try {
      const res = await api.getProducts({ limit: 200 });
      const list: Product[] = (res.data || []).map((r: any) => ({
        name: r.id || r.name,
        item_name: r.name_ar || r.name || '',
        item_group: r.category_id || '',
        standard_rate: r.price,
        cost_price: r.cost_price,
        categoryId: r.category_id,
        brandId: r.brand_id,
        barcode: r.barcode,
        description: r.description,
        image: r.image,
      }));
      const stockMap: Record<string, number> = {};
      for (const r of (res.data || [])) {
        stockMap[r.id || r.name] = r.stock || 0;
      }
      set({
        products: list,
        productMap: Object.fromEntries(list.map((p) => [p.name, p])),
        stock: { ...get().stock, ...stockMap },
        loading: false,
      });
    } catch {
      set({ loading: false });
    }
  },
}));

import { create } from 'zustand';
import type { Customer } from '../types';

const STORAGE_KEY = 'sro_customers';

interface CustomerState {
  customers: Customer[];
  addCustomer: (c: Omit<Customer, 'id' | 'created_at'>) => Customer;
  findCustomer: (query: string) => Customer[];
}

function loadCustomers(): Customer[] {
  try {
    const data = localStorage.getItem(STORAGE_KEY);
    return data ? JSON.parse(data) : [];
  } catch { return []; }
}

function saveCustomers(customers: Customer[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(customers));
}

export const useCustomerStore = create<CustomerState>((set, get) => ({
  customers: loadCustomers(),

  addCustomer: (c) => {
    const customer: Customer = {
      ...c,
      id: crypto.randomUUID(),
      created_at: new Date().toISOString(),
    };
    const all = [...get().customers, customer];
    saveCustomers(all);
    set({ customers: all });
    return customer;
  },

  findCustomer: (query) => {
    const q = query.toLowerCase();
    return get().customers.filter((c) =>
      c.name.toLowerCase().includes(q) ||
      (c.phone || '').includes(q)
    );
  },
}));

import { create } from 'zustand';
import { api } from '../lib/api';
import type { User, UserRole } from '../types';

function getUserRole(username: string): UserRole {
  const name = username.toLowerCase();
  if (name === 'administrator' || name === 'admin') return 'admin';
  try {
    const roles: Record<string, string> = JSON.parse(localStorage.getItem('sro_roles') || '{}');
    return (roles[username] as UserRole) || 'cashier';
  } catch { return 'cashier'; }
}

interface AuthState {
  user: User | null;
  isLoading: boolean;
  login: (username: string, password: string) => Promise<void>;
  logout: () => void;
  isAdmin: () => boolean;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  isLoading: false,

  login: async (username: string, password: string) => {
    set({ isLoading: true });
    try {
      // Try local API first
      const data = await api.login(username, password);
      localStorage.setItem('sro_token', data.token);
      set({
        user: { name: data.user.username, full_name: data.user.full_name || username, role: data.user.role || 'cashier' },
        isLoading: false,
      });
      return;
    } catch (err: any) {
      // Fallback to ERPNext login
      try {
        const response = await fetch('/api/method/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ usr: username, pwd: password }),
        });
        const data = await response.json();
        if (!data.message) throw new Error(data._error_message || 'Login failed');
        const role = getUserRole(username);
        localStorage.setItem('sro_token', `erpnext:${username}`);
        set({ user: { name: username, full_name: data.full_name || username, role }, isLoading: false });
      } catch (error) {
        set({ isLoading: false });
        throw error;
      }
    }
  },

  logout: () => {
    set({ user: null });
    localStorage.removeItem('sro_token');
    localStorage.removeItem('api_key');
    localStorage.removeItem('api_secret');
  },

  isAdmin: () => get().user?.role === 'admin',
}));

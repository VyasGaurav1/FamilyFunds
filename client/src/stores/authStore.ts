import { create } from 'zustand';
import type { User } from '@/types';

interface AuthState {
  token: string | null;
  user: User | null;
  isAuthenticated: boolean;

  login: (token: string, user: User) => void;
  logout: () => void;
  setUser: (user: User) => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  token: localStorage.getItem('token'),
  user: (() => {
    try {
      const raw = localStorage.getItem('user');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && (parsed.role === 'parent' || parsed.role === 'child')) {
          return parsed;
        }
      }
      return null;
    } catch {
      return null;
    }
  })(),
  isAuthenticated: (() => {
    const token = localStorage.getItem('token');
    const rawUser = localStorage.getItem('user');
    try {
      if (!token || !rawUser) return false;
      const parsed = JSON.parse(rawUser);
      return !!(parsed && (parsed.role === 'parent' || parsed.role === 'child'));
    } catch {
      return false;
    }
  })(),

  login: (token: string, user: User) => {
    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(user));
    set({ token, user, isAuthenticated: true });
  },

  logout: () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    set({ token: null, user: null, isAuthenticated: false });
  },

  setUser: (user: User) => {
    localStorage.setItem('user', JSON.stringify(user));
    set({ user });
  },
}));

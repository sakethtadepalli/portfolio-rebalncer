import { create } from 'zustand';
import type { User } from '../types';

interface AuthState {
  user: User | null;
  setUser: (user: User) => void;
  logout: () => void;
}

const stored = localStorage.getItem('user');

export const useAuthStore = create<AuthState>((set) => ({
  user: stored ? (JSON.parse(stored) as User) : null,

  setUser: (user) => {
    localStorage.setItem('jwt_token', user.token);
    localStorage.setItem('user', JSON.stringify(user));
    set({ user });
  },

  logout: () => {
    localStorage.removeItem('jwt_token');
    localStorage.removeItem('user');
    set({ user: null });
  },
}));

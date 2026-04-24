import { create } from 'zustand'

export interface AuthUser {
  id: number | null
  username: string
  department_id: number | null
  role: "admin" | "manager"
  is_active: boolean
  created_at: string | null
}

interface AuthState {
  token: string | null
  user: AuthUser | null
  setToken: (token: string) => void
  setUser: (user: AuthUser) => void
  login: (token: string, user: AuthUser) => void
  logout: () => void
}

export const useAuthStore = create<AuthState>((set) => ({
  token: null,
  user: null,
  setToken: (token) => set({ token }),
  setUser: (user) => set({ user }),
  login: (token, user) => set({ token, user }),
  logout: () => set({ token: null, user: null }),
}));

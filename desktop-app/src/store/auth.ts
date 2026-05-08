import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export interface AuthUser {
  id: number | null
  username: string
  department_id: number | null
  role: 'admin' | 'manager'
  is_active: boolean
  created_at: string | null
}

interface AuthState {
  token: string | null
  user: AuthUser | null
  lastLoginDate: string | null
  setToken: (token: string) => void
  setUser: (user: AuthUser) => void
  login: (token: string, user?: AuthUser) => void
  logout: () => void
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      token: null,
      user: null,
      lastLoginDate: null,
      setToken: (token) => set({ token }),
      setUser: (user) => set({ user }),
      login: (token, user) => set({ 
        token, 
        user: user || null, 
        lastLoginDate: new Date().toISOString().slice(0, 10) 
      }),
      logout: () => set({ token: null, user: null, lastLoginDate: null }),
    }),
    { name: 'hify-desktop-auth' }
  )
)

import { create } from 'zustand'

export const useAuth = create((set) => ({
  user: null,
  token: null,
  setSession: (user, token = null) => set({ user, token }),
  logout: () => set({ user: null, token: null }),
}))

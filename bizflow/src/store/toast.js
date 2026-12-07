import { create } from 'zustand'

export const useToast = create((set) => ({
  item: null,
  show: (text, type = 'success') =>
    set({ item: { text, type, id: crypto.randomUUID() } }),
  clear: () => set({ item: null }),
}))

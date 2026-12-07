import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export const useTheme = create(
  persist(
    (set) => ({ dark: false, toggle: () => set((s) => ({ dark: !s.dark })) }),
    { name: 'bizflow-theme' },
  ),
)

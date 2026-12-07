import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export const useLanguage = create(
  persist(
    (set) => ({ language: 'uz', select: (language) => set({ language }) }),
    { name: 'bizflow-language' },
  ),
)

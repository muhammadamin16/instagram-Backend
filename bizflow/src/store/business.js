import { create } from 'zustand'
import { persist } from 'zustand/middleware'

const initialBusiness = {
  id: 'demo',
  name: 'Moda Studio',
  category: 'Chakana savdo',
  currency: 'UZS',
  city: 'Toshkent',
  country: 'O‘zbekiston',
  channels: ['Instagram', 'Telegram'],
}
export const useBusiness = create(
  persist(
    (set) => ({
      businesses: [initialBusiness],
      active: 'demo',
      select: (active) => set({ active }),
      save: (business) =>
        set((s) => ({
          businesses: s.businesses.some((item) => item.id === business.id)
            ? s.businesses.map((item) =>
                item.id === business.id ? business : item,
              )
            : [...s.businesses, business],
          active: business.id,
        })),
    }),
    { name: 'bizflow-demo-businesses' },
  ),
)

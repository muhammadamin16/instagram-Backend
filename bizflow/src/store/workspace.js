import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import * as seed from '../mocks/data'

export const useWorkspace = create(
  persist(
    (set) => ({
      spaces: {
        demo: {
          orders: seed.orders,
          products: seed.products,
          customers: seed.customers,
          threads: seed.threads,
          notifications: seed.notifications,
          team: seed.team,
        },
      },
      mutate: (space, key, change) =>
        set((state) => {
          const current = state.spaces[space] ?? {}
          return {
            spaces: {
              ...state.spaces,
              [space]: { ...current, [key]: change(current[key] ?? []) },
            },
          }
        }),
      setValue: (space, key, value) =>
        set((state) => ({
          spaces: {
            ...state.spaces,
            [space]: { ...state.spaces[space], [key]: value },
          },
        })),
    }),
    {
      name: 'bizflow-demo-workspaces',
      storage: createJSONStorage(() => localStorage),
    },
  ),
)

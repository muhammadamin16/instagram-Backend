import { useBusiness } from './business'
import { useWorkspace } from './workspace'

const empty = []
export function useCollection(key) {
  const active = useBusiness((s) => s.active)
  const entries = useWorkspace((s) => s.spaces[active]?.[key] ?? empty)
  const mutate = useWorkspace((s) => s.mutate)
  return [entries, (change) => mutate(active, key, change)]
}
export function useSetting(key, fallback) {
  const active = useBusiness((s) => s.active)
  const value = useWorkspace((s) => s.spaces[active]?.[key] ?? fallback)
  const set = useWorkspace((s) => s.setValue)
  return [value, (value) => set(active, key, value)]
}

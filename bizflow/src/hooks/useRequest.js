import { useCallback, useEffect, useState } from 'react'

export function useRequest(loader, enabled = true) {
  const [state, set] = useState({ data: null, error: null, loading: enabled })
  const [revision, reload] = useState(0)
  useEffect(() => {
    if (!enabled) return
    let active = true
    set({ data: null, error: null, loading: true })
    Promise.resolve()
      .then(loader)
      .then(
        (data) => {
          if (active) set({ data, error: null, loading: false })
        },
        (error) => {
          if (active) set({ data: null, error, loading: false })
        },
      )
    return () => {
      active = false
    }
  }, [loader, enabled, revision])
  return { ...state, retry: useCallback(() => reload((n) => n + 1), []) }
}

import { useRequest } from '../../hooks/useRequest'
import { useState } from 'react'
import { Camera as Instagram } from 'lucide-react'
import { integrationService, live } from '../../services/api'

export function useAccounts() {
  const [selected, setSelected] = useState('')
  const result = useRequest(integrationService.list, live)
  const accounts = result.data ?? []
  return {
    ...result,
    accounts,
    account:
      accounts.find((a) => a._id === selected && a.connected) ??
      accounts.find((a) => a.connected),
    setSelected,
  }
}
export function AccountSelect({ state }) {
  return (
    state.accounts.some((a) => a.connected) && (
      <select
        aria-label="Instagram akkaunti"
        value={state.account?._id ?? ''}
        onChange={(e) => state.setSelected(e.target.value)}
      >
        {state.accounts
          .filter((a) => a.connected)
          .map((a) => (
            <option key={a._id} value={a._id}>
              @{a.username}
            </option>
          ))}
      </select>
    )
  )
}

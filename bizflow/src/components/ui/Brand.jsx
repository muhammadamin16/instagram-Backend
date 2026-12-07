import { Activity } from 'lucide-react'
import { initials } from '../../utils/format'

export function Logo({ small = false }) {
  return (
    <span className="brand">
      <span className="logo-mark">
        <Activity size={21} strokeWidth={2.7} />
      </span>
      {!small && (
        <span>
          Biz<span>Flow</span>
        </span>
      )}
    </span>
  )
}
export function Avatar({ name, variant = 0 }) {
  return (
    <span className={'avatar avatar-' + (variant % 5)} aria-hidden="true">
      {initials(name)}
    </span>
  )
}

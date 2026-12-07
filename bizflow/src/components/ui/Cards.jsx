import { useTranslation } from 'react-i18next'
import { ArrowDownRight, ArrowUpRight } from 'lucide-react'
import { copy } from '../../i18n'

export function Card({ title, subtitle, action, children, className = '' }) {
  const { t } = useTranslation()
  return (
    <section className={'card ' + className}>
      {(title || action) && (
        <div className="card-header">
          <div>
            {title && <h2>{copy(t, title)}</h2>}
            {subtitle && <p>{copy(t, subtitle)}</p>}
          </div>
          {action}
        </div>
      )}
      {children}
    </section>
  )
}
export function Heading({ title, description, actions, kicker }) {
  const { t } = useTranslation()
  return (
    <div className="page-heading">
      <div>
        {kicker && <span className="eyebrow">{kicker}</span>}
        <h1>{copy(t, title)}</h1>
        {description && <p>{copy(t, description)}</p>}
      </div>
      {actions && <div className="heading-actions">{actions}</div>}
    </div>
  )
}
export function Metric({
  label,
  value,
  delta,
  icon: Icon,
  tone = 'purple',
  detail,
}) {
  const Trend = delta?.startsWith('−') ? ArrowDownRight : ArrowUpRight
  return (
    <div className="metric card">
      <div className="metric-head">
        <span className={'metric-icon ' + tone}>
          <Icon size={19} />
        </span>
        {delta && (
          <span className={'delta ' + (delta.startsWith('−') ? 'down' : '')}>
            <Trend size={13} />
            {delta}
          </span>
        )}
      </div>
      <p>{label}</p>
      <strong>{value}</strong>
      {detail && <small>{detail}</small>}
    </div>
  )
}

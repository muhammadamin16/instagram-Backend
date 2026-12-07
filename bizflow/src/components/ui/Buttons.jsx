import { useTranslation } from 'react-i18next'
import { copy } from '../../i18n'

export function Button({
  children,
  kind = 'secondary',
  icon: Icon,
  className = '',
  ...props
}) {
  const { t } = useTranslation()
  return (
    <button className={'button ' + kind + ' ' + className} {...props}>
      {Icon && <Icon size={16} />} {copy(t, children)}
    </button>
  )
}
export function IconButton({ label, icon: Icon, ...props }) {
  return (
    <button
      type="button"
      className="icon-button"
      aria-label={label}
      title={label}
      {...props}
    >
      <Icon size={19} />
    </button>
  )
}

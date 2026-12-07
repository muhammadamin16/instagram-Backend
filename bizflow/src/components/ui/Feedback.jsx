import { useTranslation } from 'react-i18next'
import { CircleAlert, Inbox } from 'lucide-react'
import { Button } from './Buttons'

export function Empty({ text, action }) {
  const { t } = useTranslation()
  return (
    <div className="empty">
      <Inbox size={24} />
      <p>{text ?? t('empty')}</p>
      {action}
    </div>
  )
}
export function Skeleton() {
  return (
    <div className="skeleton" aria-busy="true">
      <div />
      <div />
      <div />
    </div>
  )
}
export function ErrorBox({ error, retry }) {
  return (
    <div role="alert" className="error-box">
      <CircleAlert size={18} />
      {error?.message ?? error}
      {retry && <Button onClick={retry}>Qayta urinish</Button>}
    </div>
  )
}

import { useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { X } from 'lucide-react'
import { Button, IconButton } from './Buttons'

export function Modal({ title, onClose, children }) {
  const ref = useRef()
  const id = useRef(crypto.randomUUID()).current
  const { t } = useTranslation()
  useEffect(() => {
    const dialog = ref.current
    dialog.showModal()
    return () => dialog.close()
  }, [])
  return (
    <dialog
      ref={ref}
      className="modal"
      aria-labelledby={id}
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      onClick={(e) => {
        if (e.target === ref.current) onClose()
      }}
    >
      <div className="modal-inner">
        <div className="modal-head">
          <h2 id={id}>{title}</h2>
          <IconButton label={t('close')} icon={X} onClick={onClose} />
        </div>
        {children}
      </div>
    </dialog>
  )
}
export function Confirm({ title, onCancel, onConfirm }) {
  const { t } = useTranslation()
  return (
    <Modal title={title} onClose={onCancel}>
      <p>Bu amalni tasdiqlaysizmi?</p>
      <div className="form-actions">
        <Button onClick={onCancel}>{t('cancel')}</Button>
        <Button kind="danger" onClick={onConfirm}>
          Tasdiqlash
        </Button>
      </div>
    </Modal>
  )
}

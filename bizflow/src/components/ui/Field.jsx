import { cloneElement, isValidElement, useId } from 'react'
import { useTranslation } from 'react-i18next'
import { copy } from '../../i18n'

export function Field({ label, error, children, ...props }) {
  const { t } = useTranslation()
  const fieldId = useId()
  const errorId = fieldId + '-error'
  const accessibility = {
    'aria-labelledby': fieldId,
    'aria-invalid': Boolean(error),
    'aria-describedby': error ? errorId : undefined,
  }
  const control =
    isValidElement(children) &&
    ['input', 'select', 'textarea'].includes(children.type)
      ? cloneElement(children, accessibility)
      : children
  return (
    <div className="field">
      <label>
        <span id={fieldId}>{copy(t, label)}</span>
        {control ?? <input {...props} {...accessibility} />}
      </label>
      {error && (
        <small id={errorId} role="alert">
          {error}
        </small>
      )}
    </div>
  )
}

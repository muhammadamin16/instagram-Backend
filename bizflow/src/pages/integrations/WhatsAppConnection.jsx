import { useState } from 'react'
import {
  Badge,
  Button,
  Card,
  Confirm,
  ErrorBox,
  Field,
  Skeleton,
} from '../../components/ui'
import { useRequest } from '../../hooks/useRequest'
import { live, whatsappService } from '../../services/api'

export function WhatsAppConnection() {
  const state = useRequest(whatsappService.connection, live)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)
  const [confirm, setConfirm] = useState(false)
  const connection = state.data?.connection

  async function save(event) {
    event.preventDefault()
    const form = event.currentTarget
    const fields = new FormData(form)
    setBusy(true)
    setError(null)
    try {
      await whatsappService.connect({
        phoneNumberId: fields.get('phoneNumberId').trim(),
        accessToken: fields.get('accessToken').trim(),
      })
      form.reset()
      state.retry()
    } catch (reason) {
      setError(reason)
    } finally {
      form.elements.accessToken.value = ''
      setBusy(false)
    }
  }

  async function disconnect() {
    setConfirm(false)
    setBusy(true)
    setError(null)
    try {
      await whatsappService.disconnect()
      state.retry()
    } catch (reason) {
      setError(reason)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Card title="WhatsApp" subtitle="Meta WhatsApp Cloud API">
      <p>
        Meta App Dashboard → WhatsApp → API Setup bo‘limidan Phone Number ID va
        access tokenni oling.
      </p>
      {error && <ErrorBox error={error} />}
      {!live ? (
        <Badge tone="amber">Backend ulanmagan</Badge>
      ) : state.loading ? (
        <Skeleton />
      ) : state.error ? (
        <ErrorBox error={state.error} retry={state.retry} />
      ) : (
        <>
          <Badge tone={connection ? 'green' : 'amber'}>
            {connection ? 'Raqam Meta’da tasdiqlangan' : 'Ulanmagan'}
          </Badge>
          {connection && (
            <p>
              {connection.name} {connection.displayPhone}
            </p>
          )}
          <form onSubmit={save}>
            <Field
              label="Phone Number ID"
              name="phoneNumberId"
              required
              inputMode="numeric"
              pattern="[0-9]{5,30}"
            />
            <Field
              label="WhatsApp access token"
              name="accessToken"
              required
              type="password"
              minLength={16}
              autoComplete="off"
            />
            <div className="form-actions">
              {connection && (
                <Button
                  type="button"
                  disabled={busy}
                  onClick={() => setConfirm(true)}
                >
                  Uzish
                </Button>
              )}
              <Button kind="primary" type="submit" disabled={busy}>
                {connection ? 'Qayta ulash' : 'Tekshirish va ulash'}
              </Button>
            </div>
          </form>
        </>
      )}
      <p>
        Bu bo‘lim raqam ulanishini tekshiradi. WhatsApp xabarlarini qabul qilish
        va yuborish hali ulanmagan.
      </p>
      {confirm && (
        <Confirm
          title="WhatsApp ulanishini uzish"
          onCancel={() => setConfirm(false)}
          onConfirm={disconnect}
        />
      )}
    </Card>
  )
}

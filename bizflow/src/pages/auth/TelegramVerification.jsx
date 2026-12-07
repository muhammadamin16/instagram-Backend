import { useState } from 'react'
import { Button, ErrorBox, Field } from '../../components/ui'
import { authService } from '../../services/api'

export function TelegramVerification({ pending, onVerified, onBack }) {
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)

  async function submit(event) {
    event.preventDefault()
    setBusy(true)
    setError(null)
    try {
      onVerified(
        await authService.verifyTelegram({
          challenge: pending.challenge,
          code,
        }),
      )
    } catch (reason) {
      setError(reason)
    } finally {
      setBusy(false)
    }
  }

  return (
    <form className="auth-form" onSubmit={submit}>
      <h1>Telegram orqali tasdiqlash</h1>
      <ol className="notice">
        <li>Botni oching va Start tugmasini bosing.</li>
        <li>Ro‘yxatdan o‘tishda kiritgan raqamingizni bot orqali ulashing.</li>
        <li>Bot bergan 8 xonali kodni shu yerga yozing.</li>
      </ol>
      <a
        className="button secondary"
        href={pending.url}
        target="_blank"
        rel="noopener noreferrer"
      >
        Telegram botni ochish
      </a>
      {error && <ErrorBox error={error} />}
      <Field
        label="Tasdiqlash kodi"
        value={code}
        autoComplete="one-time-code"
        inputMode="numeric"
        pattern="[0-9]{8}"
        required
        onChange={(event) =>
          setCode(event.target.value.replace(/\D/g, '').slice(0, 8))
        }
      />
      <Button kind="primary" disabled={busy}>
        Akkauntni tasdiqlash
      </Button>
      <Button type="button" onClick={onBack} disabled={busy}>
        Ro‘yxatdan o‘tishga qaytish
      </Button>
    </form>
  )
}

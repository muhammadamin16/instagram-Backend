import { WhatsAppConnection } from './WhatsAppConnection'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { UsersRound as Facebook, Camera as Instagram } from 'lucide-react'
import {
  Avatar,
  Badge,
  Button,
  Card,
  Confirm,
  ErrorBox,
  Heading,
  Skeleton,
} from '../../components/ui'
import { date } from '../../utils/format'
import { useToast } from '../../store'
import { integrationService, live } from '../../services/api'
import { platformIcons } from './integrationIcons'
import { useAccounts } from './AccountSelect'

const integrationNames = [
  'Instagram',
  'Telegram',
  'Facebook',
  'Website',
  'OpenAI',
  'Claude',
  'Gemini',
  'Click',
  'Payme',
]
export function Integrations({ platform = false }) {
  const state = useAccounts()
  const [remove, setRemove] = useState(null),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(null),
    [waiting, setWaiting] = useState(false)
  const toast = useToast((s) => s.show)
  async function change(action, id) {
    const popup =
      action === 'connect' ? window.open('about:blank', '_blank') : null
    if (action === 'connect' && !popup) {
      setError('Instagram avtorizatsiyasi uchun yangi oynaga ruxsat bering.')
      return
    }
    if (popup) popup.opener = null
    setBusy(true)
    setError(null)
    try {
      if (action === 'connect') {
        const result = await integrationService.connect()
        const url = new URL(result.url)
        if (
          url.protocol !== 'https:' ||
          !['www.instagram.com', 'instagram.com'].includes(url.hostname)
        )
          throw new Error('OAuth manzili yaroqsiz')
        popup.location.replace(url.href)
        setWaiting(true)
      }
      if (action === 'disconnect') {
        await integrationService.disconnect(id)
        setRemove(null)
        state.retry()
        toast('Akkaunt uzildi')
      }
      if (action === 'refresh') {
        await integrationService.refresh(id)
        state.retry()
        toast('Token yangilandi')
      }
    } catch (reason) {
      popup?.close()
      setError(reason)
    } finally {
      setBusy(false)
    }
  }
  return (
    <>
      <Heading
        title="Integratsiyalar"
        description="BizFlow’ga ulangan kanallar va xizmatlarni boshqaring."
      />
      {state.error && <ErrorBox error={state.error} retry={state.retry} />}
      {waiting && (
        <div className="toolbar notice">
          <span>
            Instagram oynasida avtorizatsiyani tugatib, akkauntlar ro‘yxatini
            yangilang.
          </span>
          <Button
            onClick={() => {
              state.retry()
              setWaiting(false)
            }}
          >
            Ro‘yxatni yangilash
          </Button>
        </div>
      )}
      {error && <ErrorBox error={error} />}
      {state.loading ? (
        <Skeleton />
      ) : (
        <div className="feature-grid integration-grid">
          <WhatsAppConnection />
          {(platform ? ['Instagram', 'Telegram'] : integrationNames).map(
            (name) => {
              const Icon = platformIcons[name]
              const ig = name === 'Instagram'
              const rows = ig ? state.accounts : []
              return (
                <Card
                  key={name}
                  title={name}
                  subtitle={
                    ig
                      ? 'Rasmiy Meta Instagram Login'
                      : name === 'Telegram'
                        ? 'Ro‘yxatdan o‘tishda telefonni tasdiqlash'
                        : name === 'Claude'
                          ? 'Backend orqali Instagram javoblari'
                          : 'Ulanish hali mavjud emas'
                  }
                  action={
                    <span className="metric-icon purple">
                      <Icon size={21} />
                    </span>
                  }
                >
                  <Badge
                    tone={
                      rows.some((a) => a.connected)
                        ? 'green'
                        : ig
                          ? 'amber'
                          : 'neutral'
                    }
                  >
                    {rows.some((a) => a.connected)
                      ? 'Ulangan'
                      : ig
                        ? 'Ulanmagan'
                        : name === 'Telegram'
                          ? 'Tasdiqlash boti'
                          : name === 'Claude'
                            ? 'Backend sozlamasi'
                            : 'Coming Soon'}
                  </Badge>
                  {rows.map((a) => (
                    <div className="integration-account" key={a._id}>
                      <Avatar name={a.username ?? 'I'} />
                      <span>
                        <strong>@{a.username ?? a._id}</strong>
                        <small>
                          {a.connected ? 'Ulangan' : 'Uzilgan'} · Token:{' '}
                          {date(a.expiresAt)}
                        </small>
                      </span>
                      {a.connected && (
                        <div>
                          <Button
                            disabled={busy}
                            onClick={() => change('refresh', a._id)}
                          >
                            Yangilash
                          </Button>
                          <Button disabled={busy} onClick={() => setRemove(a)}>
                            Uzish
                          </Button>
                        </div>
                      )}
                    </div>
                  ))}
                  <div className="form-actions">
                    {ig ? (
                      <>
                        <Button
                          kind="primary"
                          disabled={!live || busy}
                          onClick={() => change('connect')}
                        >
                          {rows.length ? 'Qayta ulash / Qo‘shish' : 'Ulash'}
                        </Button>
                        <Link
                          className="button secondary"
                          to="/app/automations"
                        >
                          Sozlamalar
                        </Link>
                      </>
                    ) : name === 'Telegram' ? (
                      platform ? (
                        <Link className="button secondary" to="/admin/bot">
                          Bot sozlamalari
                        </Link>
                      ) : (
                        <p>Bot yangi akkauntni tasdiqlash vaqtida ochiladi.</p>
                      )
                    ) : name === 'Claude' ? (
                      <Link className="button secondary" to="/app/knowledge">
                        AI sozlamalari
                      </Link>
                    ) : (
                      <span className="badge neutral">Hali mavjud emas</span>
                    )}
                  </div>
                </Card>
              )
            },
          )}
        </div>
      )}
      {remove && (
        <Confirm
          title={'@' + remove.username + ' akkauntini uzish'}
          onCancel={() => setRemove(null)}
          onConfirm={() => {
            if (!busy) change('disconnect', remove._id)
          }}
        />
      )}
    </>
  )
}

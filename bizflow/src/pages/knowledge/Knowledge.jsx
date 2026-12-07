import { useRequest } from '../../hooks/useRequest'
import { useCallback, useState } from 'react'
import {
  Button,
  Card,
  Empty,
  ErrorBox,
  Field,
  Heading,
  Skeleton,
} from '../../components/ui'
import { useSetting, useToast } from '../../store'
import { aiService, integrationService, live } from '../../services/api'

const knowledgeFields = [
  ['about', 'Biznes haqida'],
  ['catalog', 'Mahsulotlar haqida'],
  ['shipping', 'Yetkazib berish shartlari'],
  ['payment', 'To‘lov usullari'],
  ['returns', 'Qaytarish shartlari'],
  ['faq', 'Ko‘p beriladigan savollar'],
  ['hours', 'Ish vaqti'],
  ['address', 'Manzil'],
  ['promotions', 'Aksiyalar'],
  ['instructions', 'AI uchun maxsus ko‘rsatmalar'],
]
const preferences = [
  [
    'language',
    'Javob tili',
    ['Mijoz tilida', 'O‘zbekcha', 'Ruscha', 'English'],
  ],
  ['length', 'Javob uzunligi', ['Qisqa', 'O‘rtacha', 'Batafsil']],
  ['tone', 'Uslub', ['Samimiy', 'Rasmiy']],
]
const settingsDefault = {
  enabled: false,
  business: '',
  prompt: '',
  dailyMicroUsd: 100000,
  monthlyMicroUsd: 2000000,
}
function SettingsForm({ initial, save, formKey }) {
  const [settings, change] = useState(initial),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(null)
  async function submit(e) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      await save({
        ...settings,
        dailyMicroUsd: Number(settings.dailyMicroUsd),
        monthlyMicroUsd: Number(settings.monthlyMicroUsd),
      })
    } catch (reason) {
      setError(reason)
    } finally {
      setBusy(false)
    }
  }
  return (
    <form key={formKey} onSubmit={submit}>
      {error && <ErrorBox error={error} />}
      <label className="check">
        <input
          type="checkbox"
          checked={settings.enabled}
          onChange={(e) => change({ ...settings, enabled: e.target.checked })}
        />
        AI javoblarini yoqish
      </label>
      <Field label="Biznes ma’lumotlari">
        <textarea
          maxLength={6000}
          value={settings.business}
          onChange={(e) => change({ ...settings, business: e.target.value })}
        />
      </Field>
      <Field label="System prompt">
        <textarea
          maxLength={2000}
          value={settings.prompt}
          onChange={(e) => change({ ...settings, prompt: e.target.value })}
        />
      </Field>
      <div className="form-grid">
        {[
          ['dailyMicroUsd', 'Kunlik limit (mikroUSD)'],
          ['monthlyMicroUsd', 'Oylik limit (mikroUSD)'],
        ].map(([key, label]) => (
          <Field
            key={key}
            label={label}
            type="number"
            required
            min="0"
            max="1000000000"
            step="1"
            value={settings[key]}
            onChange={(e) => change({ ...settings, [key]: e.target.value })}
          />
        ))}
      </div>
      <Button kind="primary" disabled={busy}>
        {busy ? 'Saqlanmoqda' : 'Sozlamalarni saqlash'}
      </Button>
    </form>
  )
}
export function Knowledge() {
  const accounts = useRequest(integrationService.list, live)
  const [account, setAccount] = useState('')
  const connected = accounts.data?.filter((a) => a.connected) ?? [],
    id = account || connected[0]?._id
  const loader = useCallback(() => aiService.settings(id), [id])
  const api = useRequest(loader, live && Boolean(id))
  const [knowledge, storeKnowledge] = useSetting('knowledge', {})
  const [local, saveLocal] = useSetting('aiSettings', settingsDefault)
  const toast = useToast((s) => s.show)
  async function save(data) {
    const { enabled, business, prompt, dailyMicroUsd, monthlyMicroUsd } = data
    const payload = {
      enabled,
      business,
      prompt,
      dailyMicroUsd,
      monthlyMicroUsd,
    }
    if (live) await aiService.save(id, payload)
    else saveLocal(payload)
    toast('AI sozlamalari saqlandi')
  }
  return (
    <>
      <Heading
        title="AI bilimlar bazasi"
        description="AI javoblari uchun tasdiqlangan biznes ma’lumotlari va ko‘rsatmalar."
        actions={
          live &&
          id && (
            <select
              aria-label="Akkaunt"
              value={id}
              onChange={(e) => setAccount(e.target.value)}
            >
              {connected.map((a) => (
                <option key={a._id} value={a._id}>
                  @{a.username}
                </option>
              ))}
            </select>
          )
        }
      />
      {accounts.error && (
        <ErrorBox error={accounts.error} retry={accounts.retry} />
      )}
      <div className="split-grid">
        <Card title="AI javoblari va limitlar">
          {api.error ? (
            <ErrorBox error={api.error} retry={api.retry} />
          ) : accounts.loading || api.loading ? (
            <Skeleton />
          ) : live && !id ? (
            <Empty text="Instagram akkauntini ulang." />
          ) : (
            <SettingsForm
              key={id ?? 'demo'}
              initial={{ ...settingsDefault, ...(live ? api.data : local) }}
              save={save}
            />
          )}
        </Card>
        <Card
          title="Bilimlar bazasi qoralamasi"
          subtitle="Ushbu maydonlar brauzerda saqlanadi. Jonli AI uchun tasdiqlangan matnni biznes ma’lumotlariga kiriting."
        >
          {knowledgeFields.map(([key, label]) => (
            <Field key={key} label={label}>
              <textarea
                rows="2"
                maxLength={1200}
                value={knowledge[key] ?? ''}
                onChange={(e) =>
                  storeKnowledge({ ...knowledge, [key]: e.target.value })
                }
              />
            </Field>
          ))}
          {preferences.map(([key, label, values]) => (
            <Field key={key} label={label}>
              <select
                value={knowledge[key] ?? values[0]}
                onChange={(e) =>
                  storeKnowledge({ ...knowledge, [key]: e.target.value })
                }
              >
                {values.map((value) => (
                  <option key={value}>{value}</option>
                ))}
              </select>
            </Field>
          ))}
          {[
            ['emoji', 'Emoji ishlatish'],
            ['greeting', 'Salomlashish'],
            ['approval', 'Oldindan tasdiqlash'],
          ].map(([key, label]) => (
            <label key={key} className="check">
              <input
                type="checkbox"
                checked={Boolean(knowledge[key])}
                onChange={(e) =>
                  storeKnowledge({ ...knowledge, [key]: e.target.checked })
                }
              />
              {label}
            </label>
          ))}
          {[
            ['handoff', 'Operatorga yo‘naltirish'],
            ['restricted', 'Taqiqlangan mavzular'],
          ].map(([key, label]) => (
            <Field
              key={key}
              label={label}
              value={knowledge[key] ?? ''}
              onChange={(e) =>
                storeKnowledge({ ...knowledge, [key]: e.target.value })
              }
            />
          ))}
        </Card>
      </div>
    </>
  )
}

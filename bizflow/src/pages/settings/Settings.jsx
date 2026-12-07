import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Button, Card, Empty, Field, Heading } from '../../components/ui'
import {
  useAuth,
  useBusiness,
  useLanguage,
  useTheme,
  useToast,
} from '../../store'
import { live } from '../../services/api'

const settingsTabs = [
  'Shaxsiy profil',
  'Biznes profili',
  'Xavfsizlik',
  'Parol',
  'Til',
  'Valyuta',
  'Ko‘rinish',
  'Bildirishnomalar',
  'AI sozlamalari',
  'Integratsiyalar',
  'Jamoa huquqlari',
  'Tariflar',
  'Faol sessiyalar',
]
const settingLinks = {
  Bildirishnomalar: 'notifications',
  'AI sozlamalari': 'knowledge',
  Integratsiyalar: 'integrations',
  'Jamoa huquqlari': 'team',
  Tariflar: 'billing',
}
export function Settings() {
  const [tab, setTab] = useState(settingsTabs[0])
  const { businesses, active, save } = useBusiness(),
    business = businesses.find((b) => b.id === active)
  const { user, setSession, token } = useAuth()
  const { dark, toggle } = useTheme()
  const { language, select } = useLanguage()
  const toast = useToast((s) => s.show)
  function saveProfile(e) {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    if (tab === settingsTabs[0])
      setSession(
        { ...user, name: form.get('name'), email: form.get('email') },
        token,
      )
    else save({ ...business, ...Object.fromEntries(form) })
    toast('Sozlamalar saqlandi')
  }
  return (
    <>
      <Heading
        title="Sozlamalar"
        description="Ish maydoni va hisob parametrlarini boshqaring."
      />
      <div className="settings-layout">
        <Card>
          <nav aria-label="Sozlamalar sahifalari" className="settings-nav">
            {settingsTabs.map((item) => (
              <button
                className={item === tab ? 'active' : ''}
                onClick={() => setTab(item)}
                key={item}
              >
                {item}
              </button>
            ))}
          </nav>
        </Card>
        <Card title={tab} key={tab + active}>
          {[settingsTabs[0], settingsTabs[1], 'Valyuta'].includes(tab) && (
            <form onSubmit={saveProfile}>
              {tab === settingsTabs[0] ? (
                <>
                  <Field
                    label="Ism"
                    name="name"
                    defaultValue={user?.name}
                    required
                  />
                  <Field
                    label="Email"
                    name="email"
                    defaultValue={user?.email}
                    type="email"
                    required
                  />
                </>
              ) : tab === 'Valyuta' ? (
                <Field label="Asosiy valyuta">
                  <select
                    name="currency"
                    defaultValue={business?.currency ?? 'UZS'}
                  >
                    <option>UZS</option>
                    <option>USD</option>
                    <option>EUR</option>
                  </select>
                </Field>
              ) : (
                <>
                  <Field
                    label="Biznes nomi"
                    name="name"
                    defaultValue={business?.name}
                    required
                  />
                  <Field
                    label="Kategoriya"
                    name="category"
                    defaultValue={business?.category}
                  />
                  <Field
                    label="Telefon"
                    name="phone"
                    defaultValue={business?.phone}
                  />
                  <Field
                    label="Manzil"
                    name="address"
                    defaultValue={business?.address}
                  />
                </>
              )}
              <Button kind="primary" disabled={live}>
                Saqlash
              </Button>
              {live && <p className="notice">Profil API hali ulanmagan.</p>}
            </form>
          )}
          {tab === 'Til' && (
            <Field label="Interfeys tili">
              <select value={language} onChange={(e) => select(e.target.value)}>
                <option value="uz">O‘zbekcha</option>
                <option value="ru">Русский</option>
                <option value="en">English</option>
              </select>
            </Field>
          )}
          {tab === 'Ko‘rinish' && (
            <label className="check">
              <input type="checkbox" checked={dark} onChange={toggle} /> Dark
              mode
            </label>
          )}
          {['Xavfsizlik', 'Parol', 'Faol sessiyalar'].includes(tab) && (
            <Empty
              text={
                tab === 'Faol sessiyalar'
                  ? 'Faol sessiyalar ro‘yxati uchun backend API kutilmoqda.'
                  : 'Parol va xavfsizlik sozlamalarini boshqarish API hali ulanmagan.'
              }
            />
          )}
          {settingLinks[tab] && (
            <Link className="button primary" to={'/app/' + settingLinks[tab]}>
              {tab} sahifasini ochish
            </Link>
          )}
        </Card>
      </div>
    </>
  )
}

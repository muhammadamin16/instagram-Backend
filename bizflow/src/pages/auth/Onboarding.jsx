import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Button, Card, Field, Logo } from '../../components/ui'
import { useBusiness, useToast } from '../../store'
import { channels } from '../../mocks/data'

const onboardingSteps = [
  [
    ['name', 'Biznes nomi'],
    ['category', 'Biznes kategoriyasi'],
  ],
  [
    ['phone', 'Telefon raqami'],
    ['country', 'Davlat'],
    ['city', 'Shahar'],
    ['address', 'Manzil'],
    ['currency', 'Valyuta'],
  ],
  [['employees', 'Xodimlar soni']],
  [],
]
const onboardingSchema = z.object({
  name: z.string().trim().min(2, 'Biznes nomini yozing'),
  category: z.string().trim().min(2, 'Kategoriyani yozing'),
  phone: z.string().regex(/^\+?[\d ()-]{7,22}$/, 'Telefonni tekshiring'),
  country: z.string().min(2, 'Davlatni yozing'),
  city: z.string().min(2, 'Shaharni yozing'),
  address: z.string().min(3, 'Manzilni yozing'),
  currency: z.string().regex(/^[A-Z]{3}$/, 'Valyuta kodi uchta harf'),
  employees: z.coerce.number().int().min(1, 'Kamida bitta xodim'),
})
export function Onboarding() {
  const [step, setStep] = useState(0),
    [logo, setLogo] = useState(''),
    [selected, choose] = useState([])
  const navigate = useNavigate(),
    save = useBusiness((s) => s.save),
    toast = useToast((s) => s.show)
  const {
    register,
    trigger,
    getValues,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(onboardingSchema),
    defaultValues: { country: 'O‘zbekiston', currency: 'UZS', employees: 1 },
  })
  async function next() {
    if (await trigger(onboardingSteps[step].map(([name]) => name)))
      setStep(step + 1)
  }
  function finish(data) {
    save({
      ...data,
      logo,
      channels: selected,
      id: crypto.randomUUID(),
      plan: 'Free tarif',
    })
    sessionStorage.removeItem('bizflow-demo-onboarding')
    toast('Biznes yaratildi')
    navigate('/app/dashboard')
  }
  function upload(event) {
    const file = event.target.files?.[0]
    if (!file) return
    if (
      !['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(
        file.type,
      ) ||
      file.size > 500000
    ) {
      toast('500 KB gacha JPG, PNG, GIF yoki WebP tanlang', 'error')
      return
    }
    const reader = new FileReader()
    reader.onload = () => setLogo(reader.result)
    reader.readAsDataURL(file)
  }
  return (
    <div className="center-page">
      <Link to="/">
        <Logo />
      </Link>
      <Card title="Biznes yaratish" subtitle={`Qadam ${step + 1} / 4`}>
        <div className="step-track">
          {onboardingSteps.map((_, i) => (
            <i className={i <= step ? 'active' : ''} key={i} />
          ))}
        </div>
        <form onSubmit={handleSubmit(finish)} noValidate>
          {onboardingSteps[step].map(([name, label]) => (
            <Field
              key={name}
              label={label}
              error={errors[name]?.message}
              type={
                name === 'employees'
                  ? 'number'
                  : name === 'phone'
                    ? 'tel'
                    : 'text'
              }
              {...register(name)}
            />
          ))}
          {step === 0 && (
            <Field
              label="Biznes logotipi"
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              onChange={upload}
            />
          )}
          {step === 2 && (
            <fieldset>
              <legend>Savdo kanallari</legend>
              {channels
                .filter((x) => x !== 'Offline')
                .map((name) => (
                  <label className="check" key={name}>
                    <input
                      type="checkbox"
                      checked={selected.includes(name)}
                      onChange={() =>
                        choose(
                          selected.includes(name)
                            ? selected.filter((x) => x !== name)
                            : [...selected, name],
                        )
                      }
                    />
                    {name}
                  </label>
                ))}
            </fieldset>
          )}
          {step === 3 && (
            <div className="notice">
              <strong>{getValues('name')}</strong>
              <p>
                {getValues('city')} · {getValues('currency')}
              </p>
              <p>{selected.join(', ') || 'Savdo kanali belgilanmagan'}</p>
            </div>
          )}
          <div className="form-actions">
            {step > 0 && (
              <Button type="button" onClick={() => setStep(step - 1)}>
                Orqaga
              </Button>
            )}
            {step < 3 ? (
              <Button kind="primary" type="button" onClick={next}>
                Davom etish
              </Button>
            ) : (
              <Button kind="primary" type="submit">
                Biznes yaratish
              </Button>
            )}
          </div>
        </form>
      </Card>
    </div>
  )
}

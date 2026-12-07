import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { ArrowRight, Eye, EyeOff, Zap } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import {
  Button,
  ErrorBox,
  Field,
  IconButton,
  Language,
  Logo,
} from '../../components/ui'
import { useAuth } from '../../store'
import { authService, live } from '../../services/api'

const email = z.email('Email manzilini tekshiring')
const password = z.string().min(12, 'Kamida 12 belgi').max(128)
const schemaByMode = {
  login: z.object({ email, password, remember: z.boolean().optional() }),
  register: z
    .object({
      name: z.string().trim().min(2, 'Ismingizni kiriting'),
      surname: z.string().trim().min(2, 'Familiyangizni kiriting'),
      email,
      phone: z.string().regex(/^\+?[\d ()-]{7,22}$/, 'Telefonni tekshiring'),
      password,
      confirm: z.string(),
      agree: z.literal(true, { error: 'Shartlarga rozilik bildiring' }),
    })
    .refine((x) => x.password === x.confirm, {
      path: ['confirm'],
      message: 'Parollar bir xil bo‘lishi kerak',
    }),
  forgot: z.object({ email }),
  reset: z
    .object({ password, confirm: z.string() })
    .refine((x) => x.password === x.confirm, {
      path: ['confirm'],
      message: 'Parollar bir xil bo‘lishi kerak',
    }),
}
export function AuthPage({ mode = 'login' }) {
  const { t } = useTranslation()
  const [show, setShow] = useState(false),
    [error, setError] = useState(null),
    [step, setStep] = useState(mode)
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(schemaByMode[step]) })
  const set = useAuth((s) => s.setSession)
  const navigate = useNavigate()
  const title =
    step === 'login'
      ? t('login')
      : step === 'register'
        ? t('register')
        : step === 'forgot'
          ? t('resetPassword')
          : t('newPassword')
  async function submit(data) {
    setError(null)
    try {
      if (
        (step === 'register' || step === 'forgot' || step === 'reset') &&
        live
      )
        throw new Error('Bu amal uchun foydalanuvchi API hali ulanmagan.')
      if (step === 'forgot') {
        reset()
        setStep('reset')
        return
      }
      if (step === 'reset') {
        navigate('/login')
        return
      }
      if (live) {
        const session = await authService.login({
          email: data.email,
          password: data.password,
        })
        set(
          { name: data.email.split('@')[0], email: data.email, role: 'Owner' },
          session.token,
        )
      } else
        set({
          name:
            step === 'register'
              ? data.name + ' ' + data.surname
              : data.email.split('@')[0],
          email: data.email,
          role: 'Owner',
          mode: 'demo',
        })
      if (step === 'register' && !live)
        sessionStorage.setItem('bizflow-demo-onboarding', '1')
      navigate(step === 'register' ? '/onboarding' : '/app/dashboard')
    } catch (reason) {
      setError(reason)
    }
  }
  return (
    <div className="auth-shell">
      <div className="auth-visual">
        <Link to="/">
          <Logo />
        </Link>
        <div>
          <span className="hero-tag">
            <Zap size={16} /> BizFlow
          </span>
          <h1>
            Biznesingizni
            <br />
            bir joydan boshqaring.
          </h1>
          <p>
            Savdo, suhbatlar va avtomatizatsiyalar uchun yagona ish maydoni.
          </p>
        </div>
        <small>BizFlow · Biznes boshqaruvi</small>
      </div>
      <main className="auth-main">
        <div className="auth-top">
          <Link to="/">
            <Logo />
          </Link>
          <Language />
        </div>
        <form className="auth-form" onSubmit={handleSubmit(submit)} noValidate>
          <h1>{title}</h1>
          {!live && (
            <p className="notice">
              Demo rejim. Haqiqiy parolingizni kiritmang.
            </p>
          )}
          {error && <ErrorBox error={error} />}
          {step === 'register' && (
            <div className="form-grid">
              <Field
                label="Ism"
                error={errors.name?.message}
                {...register('name')}
              />
              <Field
                label="Familiya"
                error={errors.surname?.message}
                {...register('surname')}
              />
            </div>
          )}
          {step !== 'reset' && (
            <Field
              label="Email"
              type="email"
              autoComplete="email"
              placeholder="siz@example.com"
              error={errors.email?.message}
              {...register('email')}
            />
          )}
          {step === 'register' && (
            <Field
              label="Telefon"
              type="tel"
              placeholder="+998 90 123 45 67"
              error={errors.phone?.message}
              {...register('phone')}
            />
          )}
          {step !== 'forgot' && (
            <Field label="Parol" error={errors.password?.message}>
              <span className="password-field">
                <input
                  autoComplete={
                    step === 'login' ? 'current-password' : 'new-password'
                  }
                  type={show ? 'text' : 'password'}
                  {...register('password')}
                />
                <IconButton
                  label={show ? 'Parolni yashirish' : 'Parolni ko‘rsatish'}
                  icon={show ? EyeOff : Eye}
                  onClick={() => setShow(!show)}
                />
              </span>
            </Field>
          )}
          {['register', 'reset'].includes(step) && (
            <Field
              label="Parolni tasdiqlang"
              type={show ? 'text' : 'password'}
              autoComplete="new-password"
              error={errors.confirm?.message}
              {...register('confirm')}
            />
          )}
          {step === 'login' && (
            <div className="auth-options">
              <label>
                <input
                  type="checkbox"
                  {...register('remember')}
                  disabled
                  title="Doimiy sessiya backendga bog‘liq"
                />{' '}
                {t('remember')}
              </label>
              <Link to="/forgot-password">{t('forgotPassword')}</Link>
            </div>
          )}
          {step === 'register' && (
            <>
              <label className="check">
                <input type="checkbox" {...register('agree')} />{' '}
                <Link to="/terms" target="_blank">
                  Foydalanish shartlariga roziman
                </Link>
              </label>
              {errors.agree && (
                <small className="form-error" role="alert">
                  {errors.agree.message}
                </small>
              )}
            </>
          )}
          {step === 'reset' && !live && (
            <p className="notice">
              Email yuborilmadi. Bu tiklash formasining demo ko‘rinishi.
            </p>
          )}
          <Button kind="primary" disabled={isSubmitting} type="submit">
            {isSubmitting ? t('loading') : title}
            <ArrowRight size={16} />
          </Button>
          {step === 'login' ? (
            <p>
              Hisobingiz yo‘qmi? <Link to="/register">{t('register')}</Link>
            </p>
          ) : (
            <p>
              <Link to="/login">{t('login')} sahifasiga qaytish</Link>
            </p>
          )}
        </form>
      </main>
    </div>
  )
}

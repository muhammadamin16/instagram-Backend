import { TelegramVerification } from './TelegramVerification'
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
  login: z.object({
    email: live
      ? z
          .string()
          .trim()
          .min(1, 'Email yoki telefon raqamini kiriting')
          .max(254)
      : email,
    password,
    remember: z.boolean().optional(),
  }),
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
  const [pending, setPending] = useState(null)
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
  function acceptSession(session, loginId) {
    const user = session.user ?? {
      name: loginId.split('@')[0],
      email: loginId,
      role: 'Owner',
    }
    set(user, session.token)
    navigate(
      user.role === 'Super Admin' ? '/admin/dashboard' : '/app/dashboard',
    )
  }

  async function submit(data) {
    setError(null)
    try {
      if ((step === 'forgot' || step === 'reset') && live)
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
        if (step === 'register') {
          const { name, surname, email, phone, password } = data
          setPending(
            await authService.startTelegram({
              name,
              surname,
              email,
              phone,
              password,
            }),
          )
          return
        }
        const session = await authService.login({
          identifier: data.email,
          password: data.password,
        })
        acceptSession(session, data.email)
        return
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
        {pending ? (
          <TelegramVerification
            pending={pending}
            onVerified={acceptSession}
            onBack={() => setPending(null)}
          />
        ) : (
          <form
            className="auth-form"
            onSubmit={handleSubmit(submit)}
            noValidate
          >
            <h1>{title}</h1>
            {!live && (
              <p className="notice">Sinov uchun alohida parol ishlating.</p>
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
                label={
                  live && step === 'login' ? 'Email yoki telefon' : 'Email'
                }
                type={live && step === 'login' ? 'text' : 'email'}
                autoComplete={step === 'login' ? 'username' : 'email'}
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
              <p className="notice">Email yuborilmadi.</p>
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
        )}
      </main>
    </div>
  )
}

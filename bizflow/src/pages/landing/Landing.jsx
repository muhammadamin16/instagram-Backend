import { demoAdminEnabled } from '../../features/admin/demoAccess'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { motion } from 'framer-motion'
import {
  ArrowRight,
  ChartNoAxesCombined,
  Camera as Instagram,
  Layers,
  Menu,
  MessageCircle,
  Package,
  Play,
  Sparkles,
  UsersRound,
  Zap,
} from 'lucide-react'
import {
  Badge,
  Button,
  Card,
  IconButton,
  Language,
  Logo,
} from '../../components/ui'
import { useAuth, useBusiness } from '../../store'
import { live } from '../../services/api'
import { PlanCards } from '../../components/billing/PlanCards'
import Dashboard from '../dashboard/Dashboard'

const sections = ['home', 'features', 'integrations', 'pricing', 'about']

export function Landing() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const set = useAuth((s) => s.setSession)
  const [menu, setMenu] = useState(false)
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  function demo() {
    if (live) {
      navigate('/login')
      return
    }
    useBusiness.getState().select('demo')
    set({ name: 'Dilshod Karimov', role: 'Owner', mode: 'demo' })
    navigate('/app/dashboard')
  }
  return (
    <div className="landing" id="home">
      <header className="landing-bar">
        <Link to="/">
          <Logo />
        </Link>
        <nav className={menu ? 'open' : ''}>
          {sections.map((id) => (
            <a key={id} onClick={() => setMenu(false)} href={'#' + id}>
              {t(id)}
            </a>
          ))}
        </nav>
        <div>
          <Language />
          {demoAdminEnabled && (
            <Link className="button secondary landing-admin" to="/demo-admin">
              Super Admin
            </Link>
          )}
          <Link className="button secondary landing-login" to="/login">
            {t('login')}
          </Link>
          <Link className="button primary landing-register" to="/register">
            {t('register')}
          </Link>
          <span className="landing-menu">
            <IconButton
              label="Menyu"
              icon={Menu}
              onClick={() => setMenu((m) => !m)}
            />
          </span>
        </div>
      </header>
      <main>
        <motion.section
          className="hero"
          initial={reduce ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <span className="hero-tag">
            <Zap size={15} /> {t('heroTag')}
          </span>
          <h1>
            {t('heroLead')}
            <br className="desktop-br" /> <em>{t('heroAccent')}</em>
          </h1>
          <p>{t('heroSubtitle')}</p>
          <div className="hero-actions">
            <Link className="button primary" to="/register">
              {t('startFree')} <ArrowRight size={17} />
            </Link>
            <Button icon={Play} onClick={demo}>
              {live ? t('login') : 'Namuna kabineti'}
            </Button>
          </div>
          <div className="hero-preview" inert>
            <div className="preview-bar">
              <span>
                <i />
                <i />
                <i />
              </span>
              <Logo />
              <Badge tone="purple">Namuna</Badge>
            </div>
            <div className="preview-body">
              <aside>
                <span className="preview-workspace">Moda Studio</span>
                {[
                  'Dashboard',
                  'Xabarlar',
                  'Buyurtmalar',
                  'Mahsulotlar',
                  'Avtomatizatsiyalar',
                ].map((label, i) => (
                  <span className={i === 0 ? 'active' : ''} key={label}>
                    {label}
                  </span>
                ))}
              </aside>
              <div>
                <h2>Dashboard</h2>
                <Dashboard preview />
              </div>
            </div>
          </div>
        </motion.section>
        <section className="landing-section" id="features">
          <h2>{t('landingFeatures')}</h2>
          <div className="feature-grid">
            {[
              [
                Package,
                'Savdo va ombor',
                'Buyurtma, mahsulot va qoldiqlarni boshqaring.',
              ],
              [
                UsersRound,
                'Mijozlar bazasi',
                'Xaridlar, teglar va izohlarni bir joyda saqlang.',
              ],
              [
                Instagram,
                'Instagram avtomatizatsiyasi',
                'Kommentariya va Direct javoblari uchun qoidalar yarating.',
              ],
              [
                Sparkles,
                'AI Assistant',
                'Biznes ma’lumotlari va AI sozlamalarini boshqaring.',
              ],
              [
                MessageCircle,
                'Yagona inbox',
                'Suhbatni kuzating va operatorga topshiring.',
              ],
              [
                ChartNoAxesCombined,
                'Analitika',
                'Savdo kanallari va daromad dinamikasini solishtiring.',
              ],
            ].map(([Icon, title, description]) => (
              <Card title={title} key={title}>
                <span className="metric-icon purple">
                  <Icon size={22} />
                </span>
                <p>{description}</p>
              </Card>
            ))}
          </div>
        </section>
        <section className="landing-section" id="about">
          <h2>{t('landingSteps')}</h2>
          <div className="feature-grid">
            {[
              [
                Layers,
                'Biznes yarating',
                'Jamoa va savdo kanallarini sozlang.',
              ],
              [
                Instagram,
                'Instagram’ni ulang',
                'Rasmiy Meta avtorizatsiyasidan foydalaning.',
              ],
              [
                Zap,
                'Qoidalarni belgilang',
                'Javoblar va operatorga topshirish tartibini tanlang.',
              ],
            ].map(([Icon, title, description]) => (
              <Card title={title} key={title}>
                <Icon size={22} />
                <p>{description}</p>
              </Card>
            ))}
          </div>
        </section>
        <section className="landing-section" id="integrations">
          <h2>Integratsiyalar</h2>
          <div className="integration-strip">
            {[
              'Instagram',
              'Telegram',
              'WhatsApp',
              'Claude',
              'Click',
              'Payme',
            ].map((name) => (
              <span key={name}>{name}</span>
            ))}
          </div>
        </section>
        <section className="landing-section" id="pricing">
          <h2>{t('landingPlans')}</h2>
          <p>To‘lov tizimi ulanmagan</p>
          <PlanCards
            action={() => (
              <Link className="button secondary" to="/register">
                Boshlash
              </Link>
            )}
          />
        </section>
        <section className="landing-section faq">
          <h2>{t('landingFaq')}</h2>
          {[
            [
              'Namuna kabinetida nimalarni ko‘rish mumkin?',
              'Buyurtmalar, mahsulotlar, mijozlar va boshqa interfeyslarni namunaviy ma’lumotlar bilan ko‘ring.',
            ],
            [
              'Instagram qanday ulanadi?',
              'BizFlow backendga ulanganida, Instagram Business yoki Creator akkaunti Meta OAuth orqali ulanadi.',
            ],
            [
              'BizFlow to‘lov qabul qiladimi?',
              'Tariflar va limitlar interfeysi mavjud. To‘lov provayderlari hali ulanmagan.',
            ],
          ].map(([q, a]) => (
            <details key={q}>
              <summary>{q}</summary>
              <p>{a}</p>
            </details>
          ))}
        </section>
      </main>
      <footer>
        <Link to="/">
          <Logo />
        </Link>
        <div>
          <Link to="/privacy">{t('privacy')}</Link>
          <Link to="/terms">{t('terms')}</Link>
        </div>
        <span>© {new Date().getFullYear()} BizFlow</span>
      </footer>
    </div>
  )
}

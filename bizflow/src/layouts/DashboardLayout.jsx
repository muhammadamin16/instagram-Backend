import { demoAdminEnabled } from '../features/admin/demoAccess'
import { useEffect, useState } from 'react'
import {
  Link,
  NavLink,
  Outlet,
  useLocation,
  useNavigate,
} from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import {
  Bell,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronsUpDown,
  LogOut,
  Menu,
  Moon,
  Plus,
  Search,
  Settings,
  Sun,
} from 'lucide-react'
import { navigation, knowledgeRoute } from '../constants'
import {
  Avatar,
  Badge,
  Button,
  Field,
  IconButton,
  Language,
  Logo,
  Modal,
  SearchKey,
} from '../components/ui'
import { useAuth, useBusiness, useCollection, useTheme } from '../store'
import { live } from '../services/api'
export default function DashboardLayout() {
  const { t } = useTranslation()
  const [collapsed, setCollapsed] = useState(false),
    [drawer, setDrawer] = useState(false),
    [search, setSearch] = useState(false),
    [query, setQuery] = useState('')
  const [menu, setMenu] = useState(null)
  const location = useLocation(),
    navigate = useNavigate()
  const { businesses, active, select } = useBusiness()
  const business = businesses.find((b) => b.id === active) ?? businesses[0]
  const user = useAuth((s) => s.user),
    logout = useAuth((s) => s.logout)
  const dark = useTheme((s) => s.dark),
    toggle = useTheme((s) => s.toggle)
  const [notifications] = useCollection('notifications')
  const [threads] = useCollection('threads')
  const [orders] = useCollection('orders')
  const [customers] = useCollection('customers')
  const [products] = useCollection('products')
  const searched = query.trim().toLocaleLowerCase()
  const entityResults =
    live || searched.length < 2
      ? []
      : [
          ...orders
            .filter((o) => ('#' + o.id).includes(searched))
            .map((o) => ({ label: '#' + o.id, path: '/app/orders/' + o.id })),
          ...customers
            .filter((c) => c.name.toLocaleLowerCase().includes(searched))
            .map((c) => ({ label: c.name, path: '/app/customers/' + c.id })),
          ...products
            .filter(
              (p) =>
                p.name.toLocaleLowerCase().includes(searched) ||
                p.sku.toLocaleLowerCase().includes(searched),
            )
            .map((p) => ({
              label: p.name,
              path: '/app/products?q=' + encodeURIComponent(p.name),
            })),
        ].slice(0, 10)
  const unread = threads.reduce((sum, thread) => sum + thread.unread, 0)
  const display = user?.name ?? 'Dilshod Karimov'
  const routes = navigation
    .flatMap(([, items]) => items)
    .concat([knowledgeRoute])
  const current = location.pathname.split('/')[2] ?? 'dashboard'
  useEffect(() => {
    setDrawer(false)
    setMenu(null)
    setSearch(false)
  }, [location.pathname])
  useEffect(() => {
    const listener = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setSearch((value) => !value)
      }
    }
    window.addEventListener('keydown', listener)
    return () => window.removeEventListener('keydown', listener)
  }, [])
  function leave() {
    logout()
    navigate('/login')
  }
  return (
    <div className={'app-shell ' + (collapsed ? 'collapsed' : '')}>
      {drawer && (
        <button
          className="drawer-cover"
          onClick={() => setDrawer(false)}
          aria-label="Menyuni yopish"
        />
      )}
      <aside className={'sidebar ' + (drawer ? 'shown' : '')}>
        <div className="side-brand">
          <Link to="/" title="BizFlow">
            <Logo small={collapsed} />
          </Link>
          <IconButton
            label="Sidebar"
            icon={collapsed ? ChevronRight : ChevronLeft}
            onClick={() => setCollapsed((value) => !value)}
          />
        </div>
        {live ? (
          <div className="workspace-selector">
            <Link className="workspace-button" to="/app/integrations">
              <span className="workspace-logo">B</span>
              <span>
                <strong>BizFlow</strong>
                <small>Kanallarni boshqarish</small>
              </span>
              <ChevronRight size={15} />
            </Link>
          </div>
        ) : (
          <div className="workspace-selector">
            <button
              onClick={() => setMenu(menu === 'business' ? null : 'business')}
              aria-expanded={menu === 'business'}
              className="workspace-button"
            >
              <span className="workspace-logo">
                {business.logo ? (
                  <img src={business.logo} alt="" />
                ) : (
                  business.name[0]
                )}
              </span>
              <span>
                <strong>{business.name}</strong>
                <small>{business.plan ?? 'Pro tarif'}</small>
              </span>
              <ChevronsUpDown size={15} />
            </button>
            {menu === 'business' && (
              <div className="dropdown">
                {businesses.map((item) => (
                  <button
                    key={item.id}
                    onClick={() => {
                      select(item.id)
                      setMenu(null)
                    }}
                  >
                    {item.name} {item.id === active ? '✓' : ''}
                  </button>
                ))}
                <Link to="/onboarding">+ Biznes yaratish</Link>
              </div>
            )}
          </div>
        )}
        <nav aria-label="Asosiy menyu">
          {navigation.map(([group, items]) => (
            <div className="nav-group" key={group}>
              <span className="nav-label">{t(group)}</span>
              {items.map(([route, Icon]) => (
                <NavLink key={route} to={'/app/' + route} title={t(route)}>
                  <Icon size={18} />
                  <span>{t(route)}</span>
                  {route === 'inbox' && unread > 0 && !live && <b>{unread}</b>}
                </NavLink>
              ))}
            </div>
          ))}
        </nav>
        <div className="side-profile">
          <Avatar name={display} />
          <div>
            <strong>{display}</strong>
            <small>{user?.role ?? 'Owner'}</small>
          </div>
          <IconButton label={t('logout')} onClick={leave} icon={LogOut} />
        </div>
      </aside>
      <div className="app-main">
        <header className="topbar">
          <div className="topbar-left">
            <div className="mobile-menu">
              <IconButton
                icon={Menu}
                label="Menyuni ochish"
                onClick={() => setDrawer(true)}
              />
            </div>
            <div className="breadcrumb">
              <span>{t('workspace')}</span>
              <ChevronRight size={15} />
              <strong>{t(current)}</strong>
            </div>
          </div>
          <div className="topbar-right">
            <button
              className="search-button"
              onClick={() => {
                setQuery('')
                setSearch(true)
              }}
            >
              <Search size={17} />
              <span>{t('search')}</span>
              <SearchKey />
            </button>
            <Language />
            {!live && (
              <Link
                to="/app/orders/new"
                className="icon-button quick-order"
                title={t('newOrder')}
                aria-label={t('newOrder')}
              >
                <Plus size={19} />
              </Link>
            )}
            <IconButton
              label={t('theme')}
              icon={dark ? Sun : Moon}
              onClick={toggle}
            />
            <Link
              className="notification-button icon-button"
              to="/app/notifications"
              aria-label={t('notifications')}
            >
              <Bell size={19} />
              {notifications.some((item) => !item.read) && !live && <i />}
            </Link>
            <div className="profile-menu">
              <button
                className="profile-button"
                onClick={() => setMenu(menu === 'profile' ? null : 'profile')}
                aria-label="Profil menyusi"
                aria-expanded={menu === 'profile'}
              >
                <Avatar name={display} />
                <ChevronDown size={14} />
              </button>
              {menu === 'profile' && (
                <div className="dropdown">
                  {live && user?.role === 'Super Admin' && (
                    <Link to="/admin/dashboard">Super Admin</Link>
                  )}
                  {demoAdminEnabled && (
                    <Link to="/demo-admin">Super Admin</Link>
                  )}
                  <Link to="/app/settings">
                    <Settings size={15} />
                    {t('settings')}
                  </Link>
                  <button onClick={leave}>
                    <LogOut size={15} />
                    {t('logout')}
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>
        <main id="main-content" className="app-content">
          <Outlet />
        </main>
      </div>
      {search && (
        <Modal title="Global qidiruv" onClose={() => setSearch(false)}>
          <Field
            label={t('search')}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            autoFocus
          />
          <div className="search-results">
            {routes
              .filter(([key]) =>
                t(key).toLowerCase().includes(query.toLowerCase()),
              )
              .map(([key, Icon]) => (
                <Link key={key} to={'/app/' + key}>
                  <Icon size={17} />
                  {t(key)}
                  <ChevronRight size={14} />
                </Link>
              ))}
            {entityResults.map((item) => (
              <Link
                key={item.path + item.label}
                to={item.path}
                onClick={() => setSearch(false)}
              >
                <Search size={15} />
                {item.label}
                <ChevronRight size={14} />
              </Link>
            ))}
          </div>
          {!live && (
            <Button icon={Plus} onClick={() => navigate('/app/orders/new')}>
              {t('newOrder')}
            </Button>
          )}
        </Modal>
      )}
    </div>
  )
}

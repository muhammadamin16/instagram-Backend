import { lazy } from 'react'
import { Link, Navigate, Route, Routes } from 'react-router-dom'
import { adminPages } from '../features/admin/navigation'
import { live } from '../services/api'
import { RequireSession } from './RequireSession'

const page = (loader, name) =>
  lazy(() => loader().then((module) => ({ default: module[name] })))
const Dashboard = lazy(() => import('../pages/dashboard/Dashboard'))
const DashboardLayout = lazy(() => import('../layouts/DashboardLayout'))
const DemoAdminEntry = lazy(() => import('../pages/admin/DemoAdminEntry'))
const BotSetup = lazy(() => import('../pages/admin/bot/BotSetup'))
const AdminLayout = page(() => import('../layouts/AdminLayout'), 'AdminLayout')
const Landing = page(() => import('../pages/landing/Landing'), 'Landing')
const Auth = page(() => import('../pages/auth/AuthPage'), 'AuthPage')
const Legal = page(() => import('../pages/legal/Legal'), 'Legal')
const Onboarding = page(() => import('../pages/auth/Onboarding'), 'Onboarding')
const Orders = page(() => import('../pages/orders/Orders'), 'Orders')
const OrderDetail = page(
  () => import('../pages/orders/OrderDetail'),
  'OrderDetail',
)
const OrderEdit = page(() => import('../pages/orders/OrderEdit'), 'OrderEdit')
const Customers = page(
  () => import('../pages/customers/Customers'),
  'Customers',
)
const CustomerDetail = page(
  () => import('../pages/customers/CustomerDetail'),
  'CustomerDetail',
)
const Products = page(() => import('../pages/products/Products'), 'Products')
const Inventory = page(
  () => import('../pages/inventory/Inventory'),
  'Inventory',
)
const Inbox = page(() => import('../pages/inbox/Inbox'), 'InboxPage')
const Integrations = page(
  () => import('../pages/integrations/Integrations'),
  'Integrations',
)
const Automations = page(
  () => import('../pages/automations/Automations'),
  'Automations',
)
const Assistant = page(
  () => import('../pages/assistant/Assistant'),
  'Assistant',
)
const Knowledge = page(
  () => import('../pages/knowledge/Knowledge'),
  'Knowledge',
)
const Content = page(() => import('../pages/content/Content'), 'Content')
const Team = page(() => import('../pages/team/Team'), 'Team')
const Notifications = page(
  () => import('../pages/notifications/Notifications'),
  'Notifications',
)
const Billing = page(() => import('../pages/billing/Billing'), 'Billing')
const Settings = page(() => import('../pages/settings/Settings'), 'Settings')
const Help = page(() => import('../pages/help/Help'), 'Help')
const AdminPage = page(() => import('../pages/admin/AdminPage'), 'AdminPage')
const AdminDashboard = page(
  () => import('../pages/admin/AdminDashboard'),
  'AdminDashboard',
)
const AdminBusinesses = page(
  () => import('../pages/admin/AdminBusinesses'),
  'AdminBusinesses',
)
const AdminLimits = page(
  () => import('../pages/admin/AdminLimits'),
  'AdminLimits',
)
const Announcements = page(
  () => import('../pages/admin/Announcements'),
  'Announcements',
)
const AdminUsers = page(() => import('../pages/admin/AdminUsers'), 'AdminUsers')
function AdminIntegrations() {
  return <Integrations platform />
}
const adminScreens = {
  users: AdminUsers,
  integrations: AdminIntegrations,
  dashboard: AdminDashboard,
  businesses: AdminBusinesses,
  limits: AdminLimits,
  announcements: Announcements,
  bot: BotSetup,
}

export default function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/login" element={<Auth key="login" />} />
      <Route
        path="/register"
        element={<Auth key="register" mode="register" />}
      />
      <Route
        path="/forgot-password"
        element={<Auth key="forgot" mode="forgot" />}
      />
      <Route path="/privacy" element={<Legal privacy />} />
      <Route path="/terms" element={<Legal />} />
      <Route path="/demo-admin" element={<DemoAdminEntry />} />
      <Route element={<RequireSession />}>
        <Route
          path="/onboarding"
          element={
            live ? <Navigate to="/app/dashboard" replace /> : <Onboarding />
          }
        />
        <Route path="/app" element={<DashboardLayout />}>
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<Dashboard />} />
          <Route path="analytics" element={<Dashboard analytics />} />
          <Route path="orders" element={<Orders />} />
          <Route path="orders/new" element={<OrderEdit />} />
          <Route path="orders/:id" element={<OrderDetail />} />
          <Route path="orders/:id/edit" element={<OrderEdit editing />} />
          <Route path="customers" element={<Customers />} />
          <Route path="customers/:id" element={<CustomerDetail />} />
          <Route path="products" element={<Products />} />
          <Route path="inventory" element={<Inventory />} />
          <Route path="inbox" element={<Inbox />} />
          <Route path="integrations" element={<Integrations />} />
          <Route path="automations" element={<Automations />} />
          <Route path="assistant" element={<Assistant />} />
          <Route path="knowledge" element={<Knowledge />} />
          <Route path="content" element={<Content />} />
          <Route path="team" element={<Team />} />
          <Route path="notifications" element={<Notifications />} />
          <Route path="billing" element={<Billing />} />
          <Route path="settings" element={<Settings />} />
          <Route path="help" element={<Help />} />
        </Route>
      </Route>
      <Route element={<RequireSession admin />}>
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<Navigate to="dashboard" replace />} />
          {adminPages.map((key) => {
            const Screen = adminScreens[key]
            return (
              <Route
                key={key}
                path={key}
                element={Screen ? <Screen /> : <AdminPage page={key} />}
              />
            )
          })}
        </Route>
      </Route>
      <Route
        path="*"
        element={
          <main className="center-page">
            <h1>Sahifa topilmadi</h1>
            <Link to="/">Bosh sahifaga qaytish</Link>
          </main>
        }
      />
    </Routes>
  )
}

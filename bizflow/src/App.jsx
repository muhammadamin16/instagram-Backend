import { lazy, Suspense, useEffect } from 'react'
import { BrowserRouter, Link, Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom'
import { Skeleton, Toast } from './components/UI'
import { useAuth, useLanguage, useTheme } from './store'
import { live } from './services/api'
import i18n from './i18n'

const page=(loader,name)=>lazy(()=>loader().then(module=>({default:module[name]})))
const publicPages=()=>import('./pages/Public')
const crm=()=>import('./pages/CRM')
const communication=()=>import('./pages/Communication')
const intelligence=()=>import('./pages/Intelligence')
const management=()=>import('./pages/Management')
const Dashboard=lazy(()=>import('./pages/Dashboard'))
const DashboardLayout=lazy(()=>import('./layouts/DashboardLayout'))
const Landing=page(publicPages,'Landing'),Auth=page(publicPages,'AuthPage'),Legal=page(publicPages,'Legal'),Onboarding=page(publicPages,'Onboarding')
const Orders=page(crm,'Orders'),OrderDetail=page(crm,'OrderDetail'),OrderEdit=page(crm,'OrderEdit'),Customers=page(crm,'Customers'),CustomerDetail=page(crm,'CustomerDetail'),Products=page(crm,'Products'),Inventory=page(crm,'Inventory')
const Inbox=page(communication,'InboxPage'),Integrations=page(communication,'Integrations'),Automations=page(communication,'Automations')
const Assistant=page(intelligence,'Assistant'),Knowledge=page(intelligence,'Knowledge'),Content=page(intelligence,'Content')
const Team=page(management,'Team'),Notifications=page(management,'Notifications'),Billing=page(management,'Billing'),Settings=page(management,'Settings'),Help=page(management,'Help'),AdminLayout=page(management,'AdminLayout'),AdminPage=page(management,'AdminPage')

function Gate({admin=false}){
  const user=useAuth(s=>s.user)
  if(!user)return <Navigate to="/login" replace/>
  if(admin&&(live||user.role!=='Super Admin'))return <main className="center-page"><h1>Ruxsat yo‘q</h1><Link to="/app/dashboard">Biznes kabinetiga qaytish</Link></main>
  return <Outlet/>
}
function DemoAdmin(){
  const set=useAuth(s=>s.setSession)
  if(live||import.meta.env.VITE_ENABLE_DEMO_ADMIN!=='true')return <Navigate to="/login" replace/>
  return <main className="center-page"><h1>Super Admin demo</h1><p>Ushbu sessiya faqat namuna interfeysini ochadi.</p><Link className="button primary" to="/admin/dashboard" onClick={()=>set({name:'Demo Admin',role:'Super Admin',mode:'demo'})}>Demo panelni ochish</Link></main>
}
function NavigationEffects(){
  const location=useLocation()
  useEffect(()=>{window.scrollTo(0,0)},[location.pathname])
  return null
}
export default function App(){
  const dark=useTheme(s=>s.dark)
  const language=useLanguage(s=>s.language)
  useEffect(()=>{document.documentElement.dataset.theme=dark?'dark':'light'},[dark])
  useEffect(()=>{document.documentElement.lang=language;i18n.changeLanguage(language)},[language])
  return <BrowserRouter><a className="skip-link" href="#main-content">Asosiy tarkibga o‘tish</a><NavigationEffects/><Suspense fallback={<Skeleton/>}><Routes>
    <Route path="/" element={<Landing/>}/><Route path="/login" element={<Auth key="login"/>}/><Route path="/register" element={<Auth key="register" mode="register"/>}/><Route path="/forgot-password" element={<Auth key="forgot" mode="forgot"/>}/>
    <Route path="/privacy" element={<Legal privacy/>}/><Route path="/terms" element={<Legal/>}/><Route path="/demo-admin" element={<DemoAdmin/>}/>
    <Route element={<Gate/>}><Route path="/onboarding" element={live?<Navigate to="/app/dashboard" replace/>:<Onboarding/>}/><Route path="/app" element={<DashboardLayout/>}>
      <Route index element={<Navigate to="dashboard" replace/>}/><Route path="dashboard" element={<Dashboard/>}/><Route path="analytics" element={<Dashboard analytics/>}/>
      <Route path="orders" element={<Orders/>}/><Route path="orders/new" element={<OrderEdit/>}/><Route path="orders/:id" element={<OrderDetail/>}/><Route path="orders/:id/edit" element={<OrderEdit editing/>}/>
      <Route path="customers" element={<Customers/>}/><Route path="customers/:id" element={<CustomerDetail/>}/><Route path="products" element={<Products/>}/><Route path="inventory" element={<Inventory/>}/>
      <Route path="inbox" element={<Inbox/>}/><Route path="integrations" element={<Integrations/>}/><Route path="automations" element={<Automations/>}/>
      <Route path="assistant" element={<Assistant/>}/><Route path="knowledge" element={<Knowledge/>}/><Route path="content" element={<Content/>}/>
      <Route path="team" element={<Team/>}/><Route path="notifications" element={<Notifications/>}/><Route path="billing" element={<Billing/>}/><Route path="settings" element={<Settings/>}/><Route path="help" element={<Help/>}/>
    </Route></Route>
    <Route element={<Gate admin/>}><Route path="/admin" element={<AdminLayout/>}><Route index element={<Navigate to="dashboard" replace/>}/>{['dashboard','users','businesses','plans','subscriptions','payments','support','logs','limits','integrations','announcements'].map(key=><Route key={key} path={key} element={<AdminPage page={key}/>}/>)}</Route></Route>
    <Route path="*" element={<main className="center-page"><h1>Sahifa topilmadi</h1><Link to="/">Bosh sahifaga qaytish</Link></main>}/>
  </Routes></Suspense><Toast/></BrowserRouter>
}

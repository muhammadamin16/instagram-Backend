import { Link, Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '../store'
import { live } from '../services/api'
import { demoAdminEnabled, demoAdminRole } from '../features/admin/demoAccess'

export function RequireSession({ admin = false }) {
  const { user, token } = useAuth()
  const canManage =
    user?.role === demoAdminRole &&
    (live
      ? Boolean(token && user.phoneVerified)
      : demoAdminEnabled && user.mode === 'demo')
  if (!user)
    return (
      <Navigate
        to={admin && demoAdminEnabled ? '/demo-admin' : '/login'}
        replace
      />
    )

  if (admin && !canManage) {
    return (
      <main className="center-page">
        <h1>Ruxsat yo‘q</h1>
        <Link to="/app/dashboard">Biznes kabinetiga qaytish</Link>
      </main>
    )
  }

  return <Outlet />
}

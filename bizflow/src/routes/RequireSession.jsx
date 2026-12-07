import { Link, Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '../store'
import { demoAdminEnabled, demoAdminRole } from '../features/admin/demoAccess'

export function RequireSession({ admin = false }) {
  const user = useAuth((state) => state.user)
  if (!user)
    return (
      <Navigate
        to={admin && demoAdminEnabled ? '/demo-admin' : '/login'}
        replace
      />
    )

  if (
    admin &&
    (!demoAdminEnabled || user.role !== demoAdminRole || user.mode !== 'demo')
  ) {
    return (
      <main className="center-page">
        <h1>Ruxsat yo‘q</h1>
        <Link to="/app/dashboard">Biznes kabinetiga qaytish</Link>
      </main>
    )
  }

  return <Outlet />
}

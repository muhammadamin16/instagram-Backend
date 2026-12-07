import { Link, Navigate } from 'react-router-dom'
import {
  demoAdminEnabled,
  demoAdminRole,
} from '../../features/admin/demoAccess'
import { useAuth } from '../../store'
import { Card } from '../../components/ui'

export default function DemoAdminEntry() {
  const setSession = useAuth((state) => state.setSession)
  if (!demoAdminEnabled) return <Navigate to="/login" replace />

  return (
    <main className="center-page" id="main-content">
      <Card title="Super Admin demo">
        <p>Platforma boshqaruvini namuna ma’lumotlar bilan ko‘ring.</p>
        <Link
          className="button primary"
          to="/admin/dashboard"
          onClick={() =>
            setSession({
              name: 'Demo Admin',
              role: demoAdminRole,
              mode: 'demo',
            })
          }
        >
          Demo panelni ochish
        </Link>{' '}
        <Link className="button secondary" to="/">
          Bosh sahifa
        </Link>
      </Card>
    </main>
  )
}

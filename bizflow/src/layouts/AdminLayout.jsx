import { live } from '../services/api'
import { Link, NavLink, Outlet } from 'react-router-dom'
import { adminPages, adminTitles } from '../features/admin/navigation'

export function AdminLayout() {
  return (
    <div className="admin-shell">
      <aside>
        <Link to="/app/dashboard">← BizFlow</Link>
        <h2>Super Admin</h2>
        <nav aria-label="Super Admin">
          {adminPages.map((key, i) =>
            live &&
            !['dashboard', 'users', 'integrations', 'bot'].includes(
              key,
            ) ? null : (
              <NavLink key={key} to={'/admin/' + key}>
                {adminTitles[i]}
              </NavLink>
            ),
          )}
        </nav>
      </aside>
      <main id="main-content">
        <Outlet />
      </main>
    </div>
  )
}

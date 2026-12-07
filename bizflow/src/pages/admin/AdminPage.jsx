import { Card, Empty, Heading } from '../../components/ui'
import { PlanCards } from '../../components/billing/PlanCards'
import { adminPages, adminTitles } from '../../features/admin/navigation'

export function AdminPage({ page }) {
  const title = adminTitles[adminPages.indexOf(page)]
  return (
    <>
      <Heading title={title} />
      {page === 'plans' ? (
        <PlanCards action={() => null} />
      ) : (
        <Card>
          <Empty text="Bu ma’lumotlar uchun Super Admin API ulanmagan." />
        </Card>
      )}
    </>
  )
}

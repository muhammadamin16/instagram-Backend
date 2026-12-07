import { Badge, Card, Empty, Heading } from '../../components/ui'
import { useBusiness } from '../../store'

export function AdminBusinesses() {
  const businesses = useBusiness((state) => state.businesses)
  return (
    <>
      <Heading
        title="Bizneslar"
        description="Shu brauzerda saqlangan demo ish maydonlari."
        actions={<Badge tone="purple">Demo</Badge>}
      />
      <Card>
        {businesses.length ? (
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Nomi</th>
                  <th>Kategoriya</th>
                  <th>Shahar</th>
                  <th>Valyuta</th>
                </tr>
              </thead>
              <tbody>
                {businesses.map((business) => (
                  <tr key={business.id}>
                    <td>{business.name}</td>
                    <td>{business.category || '—'}</td>
                    <td>{business.city || '—'}</td>
                    <td>{business.currency}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <Empty text="Demo bizneslar topilmadi." />
        )}
      </Card>
    </>
  )
}

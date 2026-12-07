import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Grid2X2, List, Plus } from 'lucide-react'
import { Button, Card, Heading } from '../../components/ui'
import { money, total } from '../../utils/format'
import { useCollection } from '../../store'
import { statuses } from '../../mocks/data'
import { live } from '../../services/api'
import { SearchField } from '../../components/forms/SearchField'
import { Inactive } from '../../components/Inactive'
import { OrderTable } from '../../components/orders/OrderTable'

export function Orders() {
  const [orders] = useCollection('orders'),
    [customers] = useCollection('customers'),
    [products] = useCollection('products')
  const [mode, setMode] = useState('table'),
    [query, setQuery] = useState(''),
    [filter, setFilter] = useState('')
  const matches = orders.filter(
    (o) =>
      (!filter || o.status === filter) &&
      [o.id, customers.find((c) => c.id === o.customer)?.name ?? ''].some((x) =>
        x.toLowerCase().includes(query.toLowerCase()),
      ),
  )
  return (
    <>
      <Heading
        title="Buyurtmalar"
        description="Buyurtmalarni qabul qilishdan yetkazishgacha kuzating."
        actions={
          !live && (
            <Link className="button primary" to="/app/orders/new">
              <Plus size={17} /> Yangi buyurtma
            </Link>
          )
        }
      />
      {live ? (
        inactive
      ) : (
        <>
          <div className="toolbar">
            <SearchField value={query} onChange={setQuery} />
            <select
              aria-label="Buyurtma statusi"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
            >
              <option value="">Barcha statuslar</option>
              {statuses.map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
            <div className="segments">
              <Button
                icon={List}
                className={mode === 'table' ? 'selected' : ''}
                onClick={() => setMode('table')}
              >
                Jadval
              </Button>
              <Button
                icon={Grid2X2}
                className={mode === 'kanban' ? 'selected' : ''}
                onClick={() => setMode('kanban')}
              >
                Kanban
              </Button>
            </div>
          </div>
          {mode === 'table' ? (
            <Card>
              <OrderTable
                orders={matches}
                customers={customers}
                products={products}
                expanded
              />
            </Card>
          ) : (
            <div className="kanban">
              {statuses
                .filter((s) => !filter || s === filter)
                .map((s) => (
                  <Card
                    key={s}
                    title={s}
                    subtitle={
                      matches.filter((o) => o.status === s).length + ' buyurtma'
                    }
                  >
                    {matches
                      .filter((o) => o.status === s)
                      .map((o) => (
                        <Link
                          className="kanban-item"
                          key={o.id}
                          to={'/app/orders/' + o.id}
                        >
                          <strong>#{o.id}</strong>
                          <span>
                            {customers.find((c) => c.id === o.customer)?.name}
                          </span>
                          <b>{money(total(o))}</b>
                        </Link>
                      ))}
                  </Card>
                ))}
            </div>
          )}
        </>
      )}
    </>
  )
}

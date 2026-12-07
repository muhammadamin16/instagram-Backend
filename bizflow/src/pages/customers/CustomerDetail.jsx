import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Pencil, Plus } from 'lucide-react'
import {
  Badge,
  Button,
  Card,
  Empty,
  Heading,
  statusTone,
} from '../../components/ui'
import { date, money, total } from '../../utils/format'
import { useCollection, useToast } from '../../store'
import { live } from '../../services/api'
import { Inactive } from '../../components/Inactive'
import { CustomerForm } from './CustomerForm'
import { OrderTable } from '../../components/orders/OrderTable'

export function CustomerDetail() {
  const { id } = useParams(),
    [customers, mutate] = useCollection('customers'),
    [orders] = useCollection('orders'),
    [products] = useCollection('products'),
    [threads] = useCollection('threads')
  const [edit, setEdit] = useState(false)
  const toast = useToast((s) => s.show)
  const c = customers.find((x) => x.id === id)
  if (live) return <Inactive />
  if (!c) return <Empty text="Mijoz topilmadi." />
  const history = orders.filter((o) => o.customer === c.id)
  return (
    <>
      <Heading
        title={c.name}
        description={c.phone + ' · ' + c.email}
        actions={
          <>
            <Button icon={Pencil} onClick={() => setEdit(true)}>
              Tahrirlash
            </Button>
            <Link
              className="button primary"
              to={'/app/orders/new?customer=' + c.id}
            >
              <Plus size={16} /> Buyurtma yaratish
            </Link>
          </>
        }
      />
      <div className="split-grid">
        <Card title="Mijoz ma’lumotlari">
          <Badge tone={statusTone(c.status)}>{c.status}</Badge>
          <p>Instagram: {c.instagram || '—'}</p>
          <p>Telegram: {c.telegram || '—'}</p>
          <p>Xaridlar: {money(history.reduce((s, o) => s + total(o), 0))}</p>
          <p>Teglar: {c.tags.join(', ') || '—'}</p>
          <p>Izoh: {c.notes || '—'}</p>
        </Card>
        <Card title="Xabarlar tarixi">
          {threads
            .filter((t) => t.customer === id)
            .flatMap((t) => t.messages)
            .map((m) => (
              <p key={m.id}>
                {date(m.date)} · {m.text}
              </p>
            ))}
        </Card>
      </div>
      <Card title="Xaridlar tarixi">
        <OrderTable
          orders={history}
          customers={customers}
          products={products}
        />
      </Card>
      {edit && (
        <CustomerForm
          item={c}
          onClose={() => setEdit(false)}
          onSave={(data) => {
            mutate((list) => list.map((item) => (item.id === id ? data : item)))
            toast('Mijoz saqlandi')
          }}
        />
      )}
    </>
  )
}

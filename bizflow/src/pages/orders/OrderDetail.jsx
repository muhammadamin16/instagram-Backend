import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Package, Pencil, Printer } from 'lucide-react'
import {
  Badge,
  Button,
  Card,
  Confirm,
  Empty,
  Field,
  Heading,
  statusTone,
} from '../../components/ui'
import { date, money, total } from '../../utils/format'
import { useCollection, useToast } from '../../store'
import { statuses } from '../../mocks/data'
import { live } from '../../services/api'
import { Inactive } from '../../components/Inactive'

export function OrderDetail() {
  const { id } = useParams(),
    [orders, mutate] = useCollection('orders'),
    [customers] = useCollection('customers'),
    [products] = useCollection('products')
  const order = orders.find((o) => o.id === id)
  const [cancel, setCancel] = useState(false)
  const toast = useToast((s) => s.show)
  function update(status) {
    mutate((items) =>
      items.map((o) =>
        o.id === id
          ? {
              ...o,
              status,
              history: [
                ...o.history,
                { status, date: new Date().toISOString() },
              ],
            }
          : o,
      ),
    )
    toast('Status yangilandi')
  }
  if (live) return <Inactive />
  if (!order) return <Empty text="Buyurtma topilmadi." />
  const customer = customers.find((c) => c.id === order.customer)
  return (
    <>
      <Heading
        title={'Buyurtma #' + id}
        description={date(order.date) + ' · ' + order.channel}
        actions={
          <>
            <Button icon={Printer} onClick={() => window.print()}>
              Chek chiqarish
            </Button>
            <Link className="button primary" to={'/app/orders/' + id + '/edit'}>
              <Pencil size={15} /> Tahrirlash
            </Link>
          </>
        }
      />
      <div className="split-grid">
        <Card title="Buyurtma tarkibi">
          <ul className="item-list">
            {order.lines.map((l) => (
              <li key={l.product}>
                <Package size={18} />
                <span>{products.find((p) => p.id === l.product)?.name}</span>
                <b>
                  {l.qty} × {money(l.price)}
                </b>
              </li>
            ))}
          </ul>
          <p>Chegirma: {money(order.discount)}</p>
          <p>Yetkazib berish: {money(order.shipping)}</p>
          <h3>{money(total(order))}</h3>
        </Card>
        <Card title="Mijoz va yetkazib berish">
          <p>{customer?.name}</p>
          <p>{customer?.phone}</p>
          <p>{order.address}</p>
          <p>{order.assignee || 'Mas’ul belgilanmagan'}</p>
          <p>{order.note}</p>
          <label className="check">
            <input
              type="checkbox"
              checked={order.paid}
              onChange={(e) =>
                mutate((list) =>
                  list.map((o) =>
                    o.id === id ? { ...o, paid: e.target.checked } : o,
                  ),
                )
              }
            />{' '}
            To‘lov olingan · {order.payment}
          </label>
        </Card>
        <Card title="Status tarixi">
          <Field label="Buyurtma statusi">
            <select
              value={order.status}
              onChange={(e) =>
                e.target.value === 'Bekor qilingan'
                  ? setCancel(true)
                  : update(e.target.value)
              }
            >
              {statuses.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </Field>
          <ul className="item-list">
            {order.history.map((h, i) => (
              <li key={i}>
                <Badge tone={statusTone(h.status)}>{h.status}</Badge>
                <span>{date(h.date)}</span>
              </li>
            ))}
          </ul>
        </Card>
      </div>
      {cancel && (
        <Confirm
          title="Buyurtmani bekor qilish"
          onCancel={() => setCancel(false)}
          onConfirm={() => {
            update('Bekor qilingan')
            setCancel(false)
          }}
        />
      )}
    </>
  )
}

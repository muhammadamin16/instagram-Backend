import { Link } from 'react-router-dom'
import { Plus } from 'lucide-react'
import { Avatar, Field } from '../../components/ui'
import { money, total } from '../../utils/format'

export function ContactPanel({
  thread,
  customer,
  customerOrders,
  name,
  updateCustomers,
  updateThread,
}) {
  return (
    <aside className="contact-panel">
      <h2>Mijoz ma’lumotlari</h2>
      {thread && (
        <>
          <Avatar name={name} />
          <strong>{name}</strong>
          <p>{customer?.phone ?? 'Telefon kiritilmagan'}</p>
          <p>
            {customer?.instagram ? '@' + customer.instagram : thread.channel}
          </p>
          {customer && (
            <>
              <p>
                Jami xaridlar:{' '}
                {money(customerOrders.reduce((s, o) => s + total(o), 0))}
              </p>
              {customerOrders.slice(0, 3).map((o) => (
                <Link
                  className="contact-order"
                  key={o.id}
                  to={'/app/orders/' + o.id}
                >
                  #{o.id} · {money(total(o))}
                </Link>
              ))}
              <Field label="Teglar">
                <input
                  value={customer.tags.join(', ')}
                  onChange={(e) =>
                    updateCustomers((list) =>
                      list.map((c) =>
                        c.id === customer.id
                          ? { ...c, tags: e.target.value.split(',') }
                          : c,
                      ),
                    )
                  }
                />
              </Field>
              <Field label="Izohlar">
                <textarea
                  value={customer.notes}
                  onChange={(e) =>
                    updateCustomers((list) =>
                      list.map((c) =>
                        c.id === customer.id
                          ? { ...c, notes: e.target.value }
                          : c,
                      ),
                    )
                  }
                />
              </Field>
              <Field
                label="Operator"
                value={thread.assignee}
                onChange={(e) => updateThread({ assignee: e.target.value })}
              />
              <Link
                className="button secondary"
                to={'/app/orders/new?customer=' + customer.id}
              >
                <Plus size={16} /> Buyurtma
              </Link>
            </>
          )}
        </>
      )}
    </aside>
  )
}

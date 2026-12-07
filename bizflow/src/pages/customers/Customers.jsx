import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Plus } from 'lucide-react'
import {
  Avatar,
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
import { SearchField } from '../../components/forms/SearchField'
import { Inactive } from '../../components/Inactive'
import { CustomerForm, customerStatuses } from './CustomerForm'

const personDefault = {
  name: '',
  phone: '',
  email: '',
  instagram: '',
  telegram: '',
  status: 'Yangi',
  tags: [],
  notes: '',
}

export function Customers() {
  const [items, mutate] = useCollection('customers'),
    [orders] = useCollection('orders')
  const [query, setQuery] = useState(''),
    [filter, setFilter] = useState(''),
    [edit, setEdit] = useState(null)
  const toast = useToast((s) => s.show)
  const matches = items.filter(
    (c) =>
      (!filter || c.status === filter) &&
      [c.name, c.phone, c.email].some((s) =>
        s.toLowerCase().includes(query.toLowerCase()),
      ),
  )
  function save(item) {
    mutate((list) => [...list, item])
    toast('Mijoz qo‘shildi')
  }
  return (
    <>
      <Heading
        title="Mijozlar"
        description="Mijozlar bazasi, profil va xaridlar tarixi."
        actions={
          !live && (
            <Button
              kind="primary"
              icon={Plus}
              onClick={() => setEdit(personDefault)}
            >
              Mijoz qo‘shish
            </Button>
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
              aria-label="Mijoz kategoriyasi"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
            >
              <option value="">Barcha kategoriyalar</option>
              {customerStatuses.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </div>
          <Card>
            {matches.length ? (
              <div className="table-scroll">
                <table>
                  <thead>
                    <tr>
                      {[
                        'Mijoz',
                        'Telefon',
                        'Email',
                        'Instagram',
                        'Telegram',
                        'Buyurtmalar',
                        'Jami xaridlar',
                        'Oxirgi xarid',
                        'Status',
                      ].map((s) => (
                        <th key={s}>{s}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {matches.map((c, i) => {
                      const list = orders.filter((o) => o.customer === c.id)
                      return (
                        <tr key={c.id}>
                          <td>
                            <Link
                              className="table-person"
                              to={'/app/customers/' + c.id}
                            >
                              <Avatar variant={i} name={c.name} />
                              {c.name}
                            </Link>
                          </td>
                          <td>{c.phone}</td>
                          <td>{c.email}</td>
                          <td>{c.instagram}</td>
                          <td>{c.telegram}</td>
                          <td>{list.length}</td>
                          <td>
                            {money(list.reduce((s, o) => s + total(o), 0))}
                          </td>
                          <td>{date(list[0]?.date)}</td>
                          <td>
                            <Badge tone={statusTone(c.status)}>
                              {c.status}
                            </Badge>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <Empty text="Mijoz topilmadi." />
            )}
          </Card>
          {edit && (
            <CustomerForm
              item={edit}
              onSave={save}
              onClose={() => setEdit(null)}
            />
          )}
        </>
      )}
    </>
  )
}

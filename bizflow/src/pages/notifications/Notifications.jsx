import { useState } from 'react'
import { Bell, Check } from 'lucide-react'
import { Button, Card, Empty, Heading } from '../../components/ui'
import { date } from '../../utils/format'
import { useCollection, useSetting } from '../../store'
import { live } from '../../services/api'

export function Notifications() {
  const [items, mutate] = useCollection('notifications'),
    [preferences, setPreferences] = useSetting('notificationPreferences', {})
  const [filter, setFilter] = useState('all')
  const entries = items.filter(
    (item) =>
      filter === 'all' ||
      (filter === 'read' && item.read) ||
      (filter === 'new' && !item.read),
  )
  const types = [
    'Yangi buyurtma',
    'Yangi mijoz',
    'Yangi kommentariya',
    'Yangi Direct xabar',
    'Ombor qoldig‘i',
    'AI xatoligi',
    'Integratsiya uzilishi',
    'Obuna muddati',
  ]
  return (
    <>
      <Heading
        title="Bildirishnomalar"
        description="Buyurtmalar, ombor va integratsiya hodisalari."
        actions={
          <Button
            disabled={live || !items.some((i) => !i.read)}
            icon={Check}
            onClick={() =>
              mutate((list) => list.map((i) => ({ ...i, read: true })))
            }
          >
            Barchasini o‘qilgan qilish
          </Button>
        }
      />
      <div className="split-grid">
        <Card
          title="Bildirishnomalar markazi"
          action={
            <select
              aria-label="Bildirishnoma filtri"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
            >
              <option value="all">Barchasi</option>
              <option value="new">O‘qilmagan</option>
              <option value="read">O‘qilgan</option>
            </select>
          }
        >
          {live ? (
            <Empty text="Bildirishnoma API ulanmagan." />
          ) : entries.length ? (
            <ul className="item-list">
              {entries.map((i) => (
                <li key={i.id}>
                  <span className="metric-icon purple">
                    <Bell size={18} />
                  </span>
                  <span>
                    <strong>{i.title}</strong>
                    <small>
                      {i.text} · {date(i.date)}
                    </small>
                  </span>
                  <Button
                    onClick={() =>
                      mutate((list) =>
                        list.map((x) =>
                          x.id === i.id ? { ...x, read: !x.read } : x,
                        ),
                      )
                    }
                  >
                    {i.read ? 'O‘qilmagan qilish' : 'O‘qildi'}
                  </Button>
                </li>
              ))}
            </ul>
          ) : (
            <Empty />
          )}
        </Card>
        <Card title="Bildirishnoma sozlamalari">
          {types.map((type) => (
            <label className="check" key={type}>
              <input
                type="checkbox"
                checked={preferences[type] ?? true}
                onChange={(e) =>
                  setPreferences({ ...preferences, [type]: e.target.checked })
                }
              />
              {type}
            </label>
          ))}
        </Card>
      </div>
    </>
  )
}

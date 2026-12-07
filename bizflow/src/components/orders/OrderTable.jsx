import { Link } from 'react-router-dom'
import {
  Camera as Instagram,
  MessageCircle,
  Radio,
  Send,
  ShoppingBag,
} from 'lucide-react'
import { Avatar, Badge, Empty, statusTone } from '../ui'
import { date, money, total } from '../../utils/format'

const icons = {
  Instagram,
  Telegram: Send,
  WhatsApp: MessageCircle,
  Website: Radio,
  Offline: ShoppingBag,
}

export function OrderTable({ orders, customers, products, expanded = false }) {
  if (!orders.length) return <Empty text="Buyurtmalar hali yo‘q" />
  return (
    <div className="table-scroll">
      <table>
        <thead>
          <tr>
            <th>ID</th>
            <th>Mijoz</th>
            <th>Mahsulot</th>
            <th>Kanal</th>
            {expanded && (
              <>
                <th>Sana</th>
                <th>To‘lov turi</th>
                <th>Mas’ul</th>
              </>
            )}
            <th>Summa</th>
            <th>Holat</th>
          </tr>
        </thead>
        <tbody>
          {orders.map((order, i) => {
            const name =
              customers.find((c) => c.id === order.customer)?.name ?? '—'
            const Channel = icons[order.channel] ?? Radio
            return (
              <tr key={order.id}>
                <td>
                  <Link className="order-id" to={'/app/orders/' + order.id}>
                    #{order.id}
                  </Link>
                </td>
                <td>
                  <span className="table-person">
                    <Avatar name={name} variant={i} />
                    {name}
                  </span>
                </td>
                <td>
                  {order.lines
                    .map(
                      (line) =>
                        products.find((p) => p.id === line.product)?.name ??
                        '—',
                    )
                    .join(', ')}
                </td>
                <td>
                  <span className="table-channel">
                    <Channel size={14} />
                    {order.channel}
                  </span>
                </td>
                {expanded && (
                  <>
                    <td>{date(order.date)}</td>
                    <td>{order.payment}</td>
                    <td>{order.assignee || '—'}</td>
                  </>
                )}
                <td className="strong">{money(total(order))}</td>
                <td>
                  <Badge tone={statusTone(order.status)}>{order.status}</Badge>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

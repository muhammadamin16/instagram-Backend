import { Link } from 'react-router-dom'
import { Activity, MessageCircle, Package } from 'lucide-react'
import { Badge, Card, Empty } from '../../components/ui'
import { activity } from '../../mocks/data'

export function ActivityOverview({ active, products, threads, customers }) {
  return (
    <div className="dashboard-charts overview-bottom">
      <Card title="Eng ko‘p sotilgan mahsulotlar">
        {products.length ? (
          <ul className="item-list">
            {[...products]
              .sort((a, b) => b.sold - a.sold)
              .slice(0, 4)
              .map((product) => (
                <li key={product.id}>
                  <Package size={18} />
                  <span>
                    <strong>{product.name}</strong>
                    <small>{product.sku}</small>
                  </span>
                  <b>{product.sold} dona</b>
                </li>
              ))}
          </ul>
        ) : (
          <Empty />
        )}
      </Card>
      <Card title="Ombor ogohlantirishlari">
        {products.some((p) => p.stock <= p.minimum) ? (
          <ul className="item-list">
            {products
              .filter((p) => p.stock <= p.minimum)
              .map((p) => (
                <li key={p.id}>
                  <Package size={18} />
                  <span>{p.name}</span>
                  <Badge tone={p.stock ? 'amber' : 'red'}>{p.stock} dona</Badge>
                </li>
              ))}
          </ul>
        ) : (
          <Empty />
        )}
      </Card>
      <Card
        title="Oxirgi xabarlar"
        action={<Link to="/app/inbox">Xabarlar</Link>}
      >
        {threads.length ? (
          <ul className="item-list">
            {threads.slice(0, 3).map((thread) => (
              <li key={thread.id}>
                <MessageCircle size={17} />
                <span>
                  <strong>
                    {customers.find((c) => c.id === thread.customer)?.name}
                  </strong>
                  <small>{thread.messages.at(-1)?.text}</small>
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <Empty />
        )}
      </Card>
      <Card title="Oxirgi faoliyat">
        {active === 'demo' ? (
          <ul className="item-list">
            {activity.map((item) => (
              <li key={item.title}>
                <Activity size={17} />
                <span>
                  {item.title}
                  <small>{item.detail}</small>
                </span>
                <small>{item.time}</small>
              </li>
            ))}
          </ul>
        ) : (
          <Empty />
        )}
      </Card>
      <Card title="AI tavsiyalari">
        <p className="notice">Biznes tahlili uchun AI servisi kutilmoqda.</p>
        <Link to="/app/assistant">AI Assistant’ni ochish</Link>
      </Card>
    </div>
  )
}

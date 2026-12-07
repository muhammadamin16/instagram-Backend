import { Bot, Building2, Settings, Users } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Badge, Card, Heading, Metric } from '../../components/ui'
import { useBusiness } from '../../store'

export function AdminDashboard() {
  const businesses = useBusiness((state) => state.businesses)

  return (
    <>
      <Heading
        title="Platforma statistikasi"
        description="Shu brauzerdagi demo bizneslar va platforma sozlamalari."
        actions={<Badge tone="purple">Demo</Badge>}
      />
      <div className="metric-grid">
        <Metric
          label="Demo bizneslar"
          value={businesses.length}
          icon={Building2}
        />
        <Metric
          label="Platforma foydalanuvchilari"
          value="—"
          icon={Users}
          detail="Admin API kerak"
        />
        <Metric label="Admin API" value="Ulanmagan" icon={Settings} />
        <Metric label="Yangi bot" value="Tayyorlanmoqda" icon={Bot} />
      </div>
      <div className="split-grid">
        <Card title="Bizneslar">
          <p>Brauzerda yaratilgan demo ish maydonlarini ko‘ring.</p>
          <Link className="button secondary" to="/admin/businesses">
            Bizneslar ro‘yxati
          </Link>
        </Card>
        <Card title="Bot">
          <p>Bot uchun ajratilgan sozlamalar bo‘limi.</p>
          <Link className="button secondary" to="/admin/bot">
            Bot bo‘limi
          </Link>
        </Card>
      </div>
    </>
  )
}

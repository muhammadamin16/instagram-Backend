import { useRequest } from '../../hooks/useRequest'
import { live, platformService } from '../../services/api'
import { ErrorBox, Skeleton } from '../../components/ui'
import { Bot, Building2, Settings, Users } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Badge, Card, Heading, Metric } from '../../components/ui'

export function AdminDashboard() {
  const overview = useRequest(platformService.overview, live)

  return (
    <>
      <Heading
        title="Platforma statistikasi"
        description="Foydalanuvchilar, tasdiqlash va ulangan kanallar."
        actions={!live && <Badge tone="amber">Backend ulanmagan</Badge>}
      />
      {overview.error && (
        <ErrorBox error={overview.error} retry={overview.retry} />
      )}
      {overview.loading ? (
        <Skeleton />
      ) : (
        <div className="metric-grid">
          <Metric
            label="Foydalanuvchilar"
            value={overview.data?.users ?? '—'}
            icon={Users}
          />
          <Metric
            label="Telefon tasdiqlangan"
            value={overview.data?.verifiedUsers ?? '—'}
            icon={Building2}
          />
          <Metric
            label="Instagram akkauntlarim"
            value={overview.data?.instagramAccounts ?? '—'}
            icon={Settings}
          />
          <Metric
            label="Telegram verifikatsiyasi"
            value={
              overview.data?.telegramVerification ? 'Sozlangan' : 'Ulanmagan'
            }
            icon={Bot}
          />
        </div>
      )}
      <div className="split-grid">
        {!live && (
          <Card title="Bizneslar">
            <p>Brauzerda saqlangan ish maydonlarini ko‘ring.</p>
            <Link className="button secondary" to="/admin/businesses">
              Bizneslar ro‘yxati
            </Link>
          </Card>
        )}
        <Card title="Kanallar">
          <p>Instagram va WhatsApp akkauntlarini ulang.</p>
          <Link className="button secondary" to="/admin/integrations">
            Integratsiyalar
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

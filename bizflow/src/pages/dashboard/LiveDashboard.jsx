import { useCallback, useState } from 'react'
import { Link } from 'react-router-dom'
import { Camera, CircleAlert, MessageCircle, Sparkles } from 'lucide-react'
import {
  Badge,
  Card,
  Empty,
  ErrorBox,
  Heading,
  Metric,
  Skeleton,
} from '../../components/ui'
import { useRequest } from '../../hooks/useRequest'
import { analyticsService } from '../../services/api'
import { AccountSelect, useAccounts } from '../integrations/AccountSelect'

export function LiveDashboard({ analytics }) {
  const accounts = useAccounts()
  const id = accounts.account?._id
  const [period, setPeriod] = useState('week')
  const loadStats = useCallback(
    () => analyticsService.instagram(id, period),
    [id, period],
  )
  const stats = useRequest(loadStats, Boolean(id))
  const data = stats.data
  return (
    <>
      <Heading
        title={analytics ? 'Analitika' : 'Dashboard'}
        description="Ulangan Instagram akkauntlari va avtomatizatsiya natijalari."
        actions={
          <>
            <AccountSelect state={accounts} />
            {id && (
              <select
                aria-label="Hisobot davri"
                value={period}
                onChange={(event) => setPeriod(event.target.value)}
              >
                <option value="day">Bugun</option>
                <option value="week">Shu hafta</option>
                <option value="month">Shu oy</option>
              </select>
            )}
          </>
        }
      />
      {accounts.loading ? (
        <Skeleton />
      ) : accounts.error ? (
        <ErrorBox error={accounts.error} retry={accounts.retry} />
      ) : !id ? (
        <Empty
          text="Hisobotlarni ko‘rish uchun Instagram akkauntini ulang."
          action={
            <Link className="button primary" to="/app/integrations">
              <Camera size={16} /> Instagram’ni ulash
            </Link>
          }
        />
      ) : stats.loading ? (
        <Skeleton />
      ) : stats.error ? (
        <ErrorBox error={stats.error} retry={stats.retry} />
      ) : (
        data && (
          <div className="metric-grid">
            <Metric
              label="Kiruvchi xabarlar"
              value={data.inboundMessages}
              icon={MessageCircle}
            />
            <Metric
              label="Javob berilgan izohlar"
              value={data.repliedComments}
              icon={Camera}
            />
            <Metric
              label="AI tokenlari"
              value={
                (data.usage?.inputTokens ?? 0) + (data.usage?.outputTokens ?? 0)
              }
              icon={Sparkles}
            />
            <Metric
              label="Xatolar"
              value={data.failedJobs}
              icon={CircleAlert}
            />
          </div>
        )
      )}
      <Card
        title="Savdo hisobotlari"
        action={<Badge tone="amber">Ma’lumot manbasi kutilmoqda</Badge>}
      >
        <p>
          Daromad va buyurtma raqamlari savdo tizimi ulanganida shu yerda
          ko‘rinadi.
        </p>
      </Card>
    </>
  )
}

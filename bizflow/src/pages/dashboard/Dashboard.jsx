import { DashboardCharts } from './DashboardCharts'
import { ActivityOverview } from './ActivityOverview'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import {
  Activity,
  ArrowDownToLine,
  ArrowRight,
  CalendarDays,
  CircleDollarSign,
  Camera as Instagram,
  MessageCircle,
  Package,
  Plus,
  ShoppingBag,
  Sparkles,
  TrendingUp,
  UsersRound,
  Wallet,
} from 'lucide-react'
import {
  Badge,
  Button,
  Card,
  Empty,
  Heading,
  Metric,
} from '../../components/ui'
import { csv, date, money, number, total } from '../../utils/format'
import { chartDemo } from '../../mocks/data'
import { useAuth, useBusiness, useCollection } from '../../store'
import { live } from '../../services/api'
import { OrderTable } from '../../components/orders/OrderTable'

const dateDay = 24 * 60 * 60 * 1000
const periods = [
  ['today', 'Bugun', 1],
  ['yesterday', 'Kecha', 1],
  ['7', '7 kun', 7],
  ['30', '30 kun', 30],
  ['90', '90 kun', 90],
  ['365', 'Yil', 365],
  ['custom', 'Maxsus sana', 30],
]
const timeRange = (period, start, end) => {
  const midnight = new Date()
  midnight.setHours(0, 0, 0, 0)
  const until = +midnight + dateDay
  const days = periods.find(([key]) => key === period)?.[2] ?? 30
  if (period === 'custom' && start && end)
    return [+new Date(start + 'T00:00'), +new Date(end + 'T00:00') + dateDay]
  if (period === 'yesterday') return [+midnight - dateDay, +midnight]
  return [until - days * dateDay, until]
}
const filterRange = (orders, [start, end]) =>
  orders.filter((o) => +new Date(o.date) >= start && +new Date(o.date) < end)
const sales = (orders) =>
  orders
    .filter((o) => o.status !== 'Bekor qilingan')
    .reduce((sum, o) => sum + total(o), 0)
const delta = (value, previous) =>
  previous
    ? ((value - previous) / previous < 0 ? '−' : '+') +
      Math.abs(((value - previous) / previous) * 100).toFixed(1) +
      '%'
    : undefined

export default function Dashboard({ analytics = false, preview = false }) {
  const { t } = useTranslation()
  const [orders] = useCollection('orders'),
    [customers] = useCollection('customers'),
    [products] = useCollection('products'),
    [threads] = useCollection('threads')
  const active = useBusiness((s) => s.active)
  const user = useAuth((s) => s.user)
  const [period, setPeriod] = useState('30'),
    [start, setStart] = useState(''),
    [end, setEnd] = useState('')
  const range = timeRange(period, start, end)
  const snapshot = !live && active === 'demo' && period === '30'
  const selected = filterRange(orders, range)
  const previous = filterRange(orders, [
    range[0] - (range[1] - range[0]),
    range[0],
  ])
  const revenue = snapshot ? 24850000 : sales(selected)
  const today = sales(filterRange(orders, timeRange('today')))
  const stats = [
    [
      'revenue',
      money(revenue),
      snapshot ? '+12.8%' : delta(revenue, sales(previous)),
      Wallet,
      'purple',
    ],
    [
      'orders',
      number(snapshot ? 384 : selected.length),
      snapshot ? '+8.2%' : delta(selected.length, previous.length),
      ShoppingBag,
      'blue',
    ],
    [
      'newCustomers',
      number(snapshot ? 126 : new Set(selected.map((x) => x.customer)).size),
      snapshot
        ? '+16.4%'
        : delta(
            new Set(selected.map((x) => x.customer)).size,
            new Set(previous.map((x) => x.customer)).size,
          ),
      UsersRound,
      'green',
    ],
    [
      'aiReplies',
      number(
        snapshot
          ? 1248
          : threads
              .flatMap((x) => x.messages)
              .filter((x) => x.direction === 'outbound' && !x.operator).length,
      ),
      snapshot ? '+24.6%' : undefined,
      Sparkles,
      'pink',
    ],
  ]
  const bucketCount = Math.min(
    30,
    Math.max(1, Math.ceil((range[1] - range[0]) / dateDay)),
  )
  const chart = snapshot
    ? chartDemo.map((v, i) => ({
        label: i + 1 + ' kun',
        value: Math.round(
          (v / chartDemo.reduce((sum, point) => sum + point, 0)) * revenue,
        ),
      }))
    : Array.from({ length: bucketCount }, (_, i) => {
        const interval = (range[1] - range[0]) / bucketCount
        const from = range[0] + i * interval
        return {
          label: date(from),
          value: sales(filterRange(selected, [from, from + interval])),
        }
      })
  const distribution = snapshot
    ? [
        { name: 'Instagram', value: 48 },
        { name: 'Telegram', value: 27 },
        { name: 'WhatsApp', value: 16 },
        { name: 'Website', value: 9 },
      ]
    : Object.entries(
        selected.reduce(
          (sum, order) => ({
            ...sum,
            [order.channel]: (sum[order.channel] ?? 0) + 1,
          }),
          {},
        ),
      ).map(([name, value]) => ({ name, value }))
  const accepted = selected.filter((order) => order.status !== 'Bekor qilingan')
  const cost = accepted.reduce(
    (sum, order) =>
      sum +
      order.lines.reduce(
        (itemSum, line) =>
          itemSum +
          (products.find((p) => p.id === line.product)?.cost ?? 0) * line.qty,
        0,
      ),
    0,
  )
  const shipping = accepted.reduce(
    (sum, order) => sum + Number(order.shipping || 0),
    0,
  )
  const observedRevenue = sales(accepted)
  const operatorReplies = threads
    .flatMap((thread) => thread.messages)
    .filter(
      (message) =>
        message.operator &&
        +new Date(message.date) >= range[0] &&
        +new Date(message.date) < range[1],
    ).length
  const distributionByDay = Array.from(
    { length: Math.min(14, bucketCount) },
    (_, index) => {
      const interval = (range[1] - range[0]) / Math.min(14, bucketCount)
      const from = range[0] + index * interval
      const daily = filterRange(accepted, [from, from + interval])
      return {
        label: date(from),
        orders: daily.length,
        customers: new Set(daily.map((order) => order.customer)).size,
      }
    },
  )
  const exportReport = () =>
    csv('bizflow-hisobot.csv', [
      ['ID', 'Sana', 'Kanal', 'Holat', 'Summa'],
      ...selected.map((o) => [o.id, o.date, o.channel, o.status, total(o)]),
    ])
  const datePicker = (
    <>
      <label className="date-control">
        <CalendarDays size={16} />
        <select
          aria-label="Hisobot davri"
          value={period}
          onChange={(e) => setPeriod(e.target.value)}
        >
          {periods.map(([key, label]) => (
            <option key={key} value={key}>
              {label === '30 kun' ? 'Oxirgi 30 kun' : label}
            </option>
          ))}
        </select>
      </label>
      {period === 'custom' && (
        <div className="date-range">
          <input
            type="date"
            aria-label="Boshlanish sanasi"
            value={start}
            onChange={(e) => setStart(e.target.value)}
          />
          <input
            type="date"
            aria-label="Tugash sanasi"
            min={start}
            value={end}
            onChange={(e) => setEnd(e.target.value)}
          />
        </div>
      )}
    </>
  )
  if (live && !preview)
    return (
      <>
        <Heading
          title={t(analytics ? 'analytics' : 'dashboard')}
          description="Instagram faoliyati avtomatizatsiya sahifasida ko‘rsatiladi."
          actions={
            <Link className="button primary" to="/app/automations">
              <Activity size={16} />
              Instagram statistikasi
            </Link>
          }
        />
        <Empty text="Savdo va CRM statistikasi uchun biznes API hali mavjud emas." />
      </>
    )
  return (
    <div className={'dashboard ' + (preview ? 'dashboard-preview' : '')}>
      {!preview && (
        <Heading
          title={
            analytics
              ? t('analytics')
              : t('greeting', { name: user?.name?.split(' ')[0] ?? 'Dilshod' })
          }
          description={
            analytics
              ? 'Savdo, xarajat va mijozlar ko‘rsatkichlarini tahlil qiling.'
              : t('overview')
          }
          actions={
            <>
              {!live && <Badge tone="purple">{t('demo')}</Badge>}
              {datePicker}
              {analytics ? (
                <Button icon={ArrowDownToLine} onClick={exportReport}>
                  {t('export')}
                </Button>
              ) : (
                <Link className="button primary" to="/app/orders/new">
                  <Plus size={17} />
                  {t('newOrder')}
                </Link>
              )}
            </>
          }
        />
      )}
      <div className="metric-grid">
        {stats.map(([key, value, change, icon, tone]) => (
          <Metric
            key={key}
            label={t(key)}
            value={value}
            delta={change}
            icon={icon}
            tone={tone}
          />
        ))}
      </div>
      <DashboardCharts
        chart={chart}
        distribution={distribution}
        revenue={revenue}
        snapshot={snapshot}
      />
      {analytics && (
        <>
          <div className="metric-grid">
            {[
              ['Demo savdo daromadi', observedRevenue],
              ['Tannarx', cost],
              ['Yalpi foyda', observedRevenue - cost],
              ['Yetkazishdan keyingi foyda', observedRevenue - cost - shipping],
            ].map(([label, value]) => (
              <Metric
                key={label}
                label={label}
                value={money(value)}
                icon={CircleDollarSign}
              />
            ))}
          </div>
          <div className="split-grid">
            <Card
              title="Buyurtmalar va mijozlar"
              subtitle="Tanlangan davr bo‘yicha demo operatsiyalar"
            >
              <div className="area-chart">
                <ResponsiveContainer
                  width="100%"
                  height="100%"
                  minWidth={1}
                  minHeight={1}
                >
                  <BarChart data={distributionByDay}>
                    <CartesianGrid vertical={false} stroke="var(--line)" />
                    <XAxis
                      dataKey="label"
                      tickLine={false}
                      axisLine={false}
                      minTickGap={36}
                      tick={{ fontSize: 10, fill: 'var(--muted)' }}
                    />
                    <YAxis
                      width={30}
                      allowDecimals={false}
                      tickLine={false}
                      axisLine={false}
                      tick={{ fontSize: 10, fill: 'var(--muted)' }}
                    />
                    <Tooltip isAnimationActive={false} />
                    <Bar
                      dataKey="orders"
                      name="Buyurtmalar"
                      fill="#7546f5"
                      radius={[4, 4, 0, 0]}
                      isAnimationActive={false}
                    />
                    <Bar
                      dataKey="customers"
                      name="Mijozlar"
                      fill="#bca7f9"
                      radius={[4, 4, 0, 0]}
                      isAnimationActive={false}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>
            <Card title="AI va operator javoblari">
              <ul className="item-list">
                <li>
                  <span>Demo operator javoblari</span>
                  <strong>{operatorReplies}</strong>
                </li>
                <li>
                  <span>AI konversiyasi</span>
                  <Badge tone="amber">Analitika API kerak</Badge>
                </li>
                <li>
                  <span>Javob tezligi</span>
                  <Badge tone="amber">Analitika API kerak</Badge>
                </li>
              </ul>
            </Card>
          </div>
        </>
      )}
      {!analytics && (
        <Card
          title={t('recent')}
          subtitle="Eng so‘nggi savdo operatsiyalari"
          className="recent-card"
          action={
            <Link className="button secondary" to="/app/orders">
              {t('all')}
              <ArrowRight size={16} />
            </Link>
          }
        >
          <OrderTable
            orders={orders.slice(0, 5)}
            customers={customers}
            products={products}
          />
        </Card>
      )}
      {!preview && (
        <>
          <div className="metric-grid extra-metrics">
            {[
              ['todayRevenue', money(today), Wallet],
              [
                'unanswered',
                threads.filter(
                  (x) => x.messages.at(-1)?.direction === 'inbound',
                ).length,
                MessageCircle,
              ],
              [
                'stock',
                number(products.reduce((sum, p) => sum + p.stock, 0)),
                Package,
              ],
              [
                'average',
                money(selected.length ? sales(selected) / selected.length : 0),
                TrendingUp,
              ],
              ...(analytics
                ? [
                    [
                      'Tannarx',
                      money(
                        selected.reduce(
                          (sum, o) =>
                            sum +
                            o.lines.reduce(
                              (c, line) =>
                                c +
                                (products.find((p) => p.id === line.product)
                                  ?.cost || 0) *
                                  line.qty,
                              0,
                            ),
                          0,
                        ),
                      ),
                      CircleDollarSign,
                    ],
                  ]
                : []),
            ].map(([label, value, icon]) => (
              <Metric key={label} label={t(label)} value={value} icon={icon} />
            ))}
          </div>
          <ActivityOverview
            active={active}
            products={products}
            threads={threads}
            customers={customers}
          />
        </>
      )}
    </div>
  )
}

import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { useTranslation } from 'react-i18next'
import { Badge, Card, Empty } from '../../components/ui'
import { money, number } from '../../utils/format'

const colors = ['#7041f4', '#a68cf9', '#cabeff', '#e7e0ff', '#f0edff']

export function DashboardCharts({ chart, distribution, revenue, snapshot }) {
  const { t } = useTranslation()
  const count = distribution.reduce((sum, item) => sum + item.value, 0)
  return (
    <div className="dashboard-charts">
      <Card
        title={t('dynamics')}
        subtitle="Davr bo‘yicha savdo tushumi"
        className="sales-card"
        action={
          <span className="chart-key">
            <i /> Daromad
          </span>
        }
      >
        <div className="sales-value">
          <strong>{money(revenue)}</strong>
          {snapshot && <Badge tone="green">+12.8%</Badge>}
        </div>
        <div className="area-chart">
          <ResponsiveContainer
            width="100%"
            height="100%"
            minWidth={1}
            minHeight={1}
          >
            <AreaChart
              data={chart}
              margin={{ left: 0, right: 6, top: 9, bottom: 0 }}
            >
              <defs>
                <linearGradient id="revenue-fill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#8f6afb" stopOpacity=".23" />
                  <stop offset="100%" stopColor="#8f6afb" stopOpacity=".015" />
                </linearGradient>
              </defs>
              <CartesianGrid
                stroke="var(--line)"
                vertical={false}
                strokeDasharray="4 4"
              />
              <XAxis
                dataKey="label"
                axisLine={false}
                tickLine={false}
                tickMargin={12}
                minTickGap={30}
                tick={{ fill: 'var(--muted)', fontSize: 11 }}
              />
              <YAxis
                width={41}
                axisLine={false}
                tickLine={false}
                tick={{ fill: 'var(--muted)', fontSize: 11 }}
                tickFormatter={(value) =>
                  value === 0
                    ? '0'
                    : value >= 1e6
                      ? value / 1e6 + 'm'
                      : number(value / 1000) + 'k'
                }
              />
              <Tooltip
                isAnimationActive={false}
                wrapperStyle={{ pointerEvents: 'none' }}
                content={({ active, payload, label }) =>
                  active && payload?.length ? (
                    <div className="chart-tooltip">
                      <small>{label}</small>
                      <strong>{money(payload[0].value)}</strong>
                    </div>
                  ) : null
                }
              />
              <Area
                type="monotone"
                dataKey="value"
                stroke="#7546f5"
                strokeWidth={3}
                fill="url(#revenue-fill)"
                isAnimationActive={false}
                activeDot={{ r: 5 }}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </Card>
      <Card
        title={t('channels')}
        subtitle="Manbalar bo‘yicha taqsimot"
        className="channel-card"
      >
        {count ? (
          <>
            <div className="donut">
              <ResponsiveContainer
                width="100%"
                height="100%"
                minWidth={1}
                minHeight={1}
              >
                <PieChart>
                  <Pie
                    data={distribution}
                    dataKey="value"
                    nameKey="name"
                    innerRadius="67%"
                    outerRadius="90%"
                    paddingAngle={4}
                    cornerRadius={6}
                    stroke="none"
                    isAnimationActive={false}
                    startAngle={90}
                    endAngle={-270}
                  >
                    {distribution.map((item, i) => (
                      <Cell key={item.name} fill={colors[i % colors.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
              <div className="donut-text">
                <strong>{snapshot ? '384' : count}</strong>
                <small>Buyurtmalar</small>
              </div>
            </div>
            <ul className="channel-legend">
              {distribution.map(({ name, value }, i) => (
                <li key={name}>
                  <i style={{ background: colors[i % colors.length] }} />
                  <span>{name}</span>
                  <strong>{Math.round((value / count) * 100)}%</strong>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <Empty />
        )}
      </Card>
    </div>
  )
}

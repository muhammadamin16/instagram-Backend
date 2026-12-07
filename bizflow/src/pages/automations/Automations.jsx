import { useRequest } from '../../hooks/useRequest'
import { useCallback, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowDown,
  ArrowUp,
  CircleAlert,
  Camera as Instagram,
  MessageCircle,
  Plus,
  Send,
  Sparkles,
  Trash2,
  Zap,
} from 'lucide-react'
import {
  Badge,
  Button,
  Card,
  Empty,
  ErrorBox,
  Heading,
  IconButton,
  Metric,
  Skeleton,
} from '../../components/ui'
import { date } from '../../utils/format'
import { useSetting, useToast } from '../../store'
import { analyticsService, automationService, live } from '../../services/api'
import { RuleForm } from './RuleForm'
import { AccountSelect, useAccounts } from '../integrations/AccountSelect'

const ruleDefault = {
  comments: false,
  direct: false,
  privateReply: false,
  keywords: [],
  blockedWords: [],
}
const workflowDefault = [
  'Yangi kommentariya',
  'Kalit so‘zni tekshirish',
  'Mahsulotni aniqlash',
  'AI javob tayyorlash',
  'Direct orqali yuborish',
].map((title, i) => ({ id: 'step-' + i, title }))
const availableSteps = [
  'Yangi kommentariya',
  'Direct xabar',
  'Kalit so‘zni tekshirish',
  'Mahsulotni aniqlash',
  'AI javob tayyorlash',
  'Operator tasdig‘i',
  'Kommentariyaga javob',
  'Direct orqali yuborish',
]

export function Automations() {
  const accounts = useAccounts(),
    id = accounts.account?._id
  const [period, setPeriod] = useState('day')
  const ruleLoader = useCallback(() => automationService.rules(id), [id])
  const statsLoader = useCallback(
    () => analyticsService.instagram(id, period),
    [id, period],
  )
  const commentLoader = useCallback(() => automationService.comments(id), [id])
  const rules = useRequest(ruleLoader, live && Boolean(id)),
    stats = useRequest(statsLoader, live && Boolean(id)),
    comments = useRequest(commentLoader, live && Boolean(id))
  const [draft, saveDraft] = useSetting('automationRules', ruleDefault)
  const [workflow, saveWorkflow] = useSetting('workflow', workflowDefault),
    [step, setStep] = useState(availableSteps[0])
  const toast = useToast((s) => s.show)
  function move(index, direction) {
    const next = [...workflow]
    const position = index + direction
    if (position < 0 || position >= next.length) return
    ;[next[position], next[index]] = [next[index], next[position]]
    saveWorkflow(next)
  }
  async function save(values) {
    if (live) await automationService.save(id, values)
    else saveDraft(values)
    toast(live ? 'Qoidalar saqlandi' : 'Qoidalar brauzerda saqlandi')
  }
  return (
    <>
      <Heading
        title="Instagram avtomatizatsiyasi"
        description="Kommentariyalar, Direct javoblari va kalit so‘zlar."
        actions={
          <>
            <AccountSelect state={accounts} />
            <Link className="button secondary" to="/app/integrations">
              <Instagram size={17} /> Instagram akkauntlari
            </Link>
          </>
        }
      />
      {accounts.error && (
        <ErrorBox error={accounts.error} retry={accounts.retry} />
      )}
      <p className="notice">
        {!id
          ? 'Instagram ulanmagan. Akkaunt ulangandan keyin avtomatik javoblar ishlaydi.'
          : `@${accounts.account.username} ulangan. AI javoblari AI bilimlar bazasidagi sozlamalarga amal qiladi.`}
      </p>
      {id && (
        <div className="toolbar">
          <select
            aria-label="Instagram statistikasi davri"
            value={period}
            onChange={(e) => setPeriod(e.target.value)}
          >
            <option value="day">Kunlik</option>
            <option value="week">Haftalik</option>
            <option value="month">Oylik</option>
          </select>
        </div>
      )}
      {stats.loading ? (
        <Skeleton />
      ) : stats.error ? (
        <ErrorBox error={stats.error} retry={stats.retry} />
      ) : (
        <div className="metric-grid">
          {[
            [
              'Javob berilgan izohlar',
              stats.data?.repliedComments,
              MessageCircle,
            ],
            ['Kiruvchi Direct', stats.data?.inboundMessages, Send],
            [
              'Claude tokenlari',
              stats.data?.usage
                ? stats.data.usage.inputTokens + stats.data.usage.outputTokens
                : undefined,
              Sparkles,
            ],
            ['Xatoliklar', stats.data?.failedJobs, CircleAlert],
          ].map(([label, value, icon]) => (
            <Metric
              key={label}
              label={label}
              value={value ?? '—'}
              icon={icon}
            />
          ))}
        </div>
      )}
      {stats.data?.usage && (
        <p className="notice">
          Claude xarajati: USD{' '}
          {(stats.data.usage.costMicroUsd / 1000000).toFixed(6)} · Natijasi
          noma’lum rezerv: USD{' '}
          {(stats.data.usage.unresolvedMicroUsd / 1000000).toFixed(6)}
        </p>
      )}
      <div className="split-grid">
        <Card title="Avtomatik javob qoidalari">
          {rules.loading ? (
            <Skeleton />
          ) : rules.error ? (
            <ErrorBox error={rules.error} retry={rules.retry} />
          ) : live && !id ? (
            <Empty text="Instagram akkauntini ulang." />
          ) : (
            <RuleForm
              key={id ?? 'demo'}
              initial={{ ...ruleDefault, ...(live ? rules.data : draft) }}
              onSave={save}
              isLive={live}
            />
          )}
        </Card>
        <Card
          title="Workflow konstruktori"
          subtitle="Qadamlar yuqoridan pastga ulanadi. Konstruktordagi loyiha Instagram’da bajarilmaydi."
        >
          <div className="workflow">
            {workflow.map((item, i) => (
              <div className="workflow-step" key={item.id}>
                <Zap size={17} />
                <strong>{item.title}</strong>
                <IconButton
                  icon={ArrowUp}
                  label="Yuqoriga ko‘chirish"
                  disabled={!i}
                  onClick={() => move(i, -1)}
                />
                <IconButton
                  icon={ArrowDown}
                  label="Pastga ko‘chirish"
                  disabled={i === workflow.length - 1}
                  onClick={() => move(i, 1)}
                />
                <IconButton
                  icon={Trash2}
                  label="Blokni o‘chirish"
                  onClick={() =>
                    saveWorkflow(workflow.filter((node) => node.id !== item.id))
                  }
                />
              </div>
            ))}
          </div>
          <div className="toolbar">
            <select
              aria-label="Yangi blok"
              value={step}
              onChange={(e) => setStep(e.target.value)}
            >
              {availableSteps.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
            <Button
              icon={Plus}
              onClick={() =>
                saveWorkflow([
                  ...workflow,
                  { id: crypto.randomUUID(), title: step },
                ])
              }
            >
              Blok qo‘shish
            </Button>
          </div>
        </Card>
      </div>
      <Card title="Kommentariya tarixi">
        {comments.loading ? (
          <Skeleton />
        ) : comments.error ? (
          <ErrorBox error={comments.error} retry={comments.retry} />
        ) : comments.data?.length ? (
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Mijoz</th>
                  <th>Kommentariya</th>
                  <th>Sana</th>
                  <th>Holat</th>
                </tr>
              </thead>
              <tbody>
                {comments.data.map((c) => (
                  <tr key={c._id}>
                    <td>{c.sender}</td>
                    <td>{c.text}</td>
                    <td>{date(c.createdAt)}</td>
                    <td>
                      <Badge tone={c.repliedAt ? 'green' : 'amber'}>
                        {c.privateRepliedAt
                          ? 'Kommentariya va Direct'
                          : c.repliedAt
                            ? 'Javob berilgan'
                            : c.handoff
                              ? 'Operator zarur'
                              : 'Kutilmoqda'}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <Empty text="Kommentariya tarixi mavjud emas." />
        )}
      </Card>
    </>
  )
}

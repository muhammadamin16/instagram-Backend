import { ContactPanel } from './ContactPanel'
import { useRequest } from '../../hooks/useRequest'
import { useCallback, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowLeft,
  ImagePlus,
  Camera as Instagram,
  MessageCircle,
  Plus,
  Search,
  Send,
  Smile,
  Sparkles,
} from 'lucide-react'
import {
  Avatar,
  Button,
  Empty,
  ErrorBox,
  Field,
  Heading,
  IconButton,
  Skeleton,
} from '../../components/ui'
import { date, money, time, total } from '../../utils/format'
import { useCollection, useToast } from '../../store'
import { live, messageService } from '../../services/api'
import { platformIcons } from '../integrations/integrationIcons'
import { AccountSelect, useAccounts } from '../integrations/AccountSelect'

const filters = [
  'Barchasi',
  'Instagram',
  'Telegram',
  'WhatsApp',
  'O‘qilmagan',
  'Javobsiz',
  'AI javob bergan',
  'Operator javob bergan',
]
const samples = [
  'Salom! Qanday yordam bera olaman?',
  'Ma’lumotni tekshirib, sizga qaytamiz.',
  'Savolingiz uchun rahmat!',
]

export function InboxPage() {
  const accounts = useAccounts(),
    account = accounts.account?._id
  const loader = useCallback(() => messageService.list(account), [account])
  const conversations = useRequest(loader, live && Boolean(account))
  const [local, mutate] = useCollection('threads'),
    [customers, updateCustomers] = useCollection('customers'),
    [orders] = useCollection('orders')
  const [selected, setSelected] = useState(''),
    [query, setQuery] = useState(''),
    [filter, setFilter] = useState('Barchasi'),
    [mobile, setMobile] = useState(false)
  const [text, setText] = useState(''),
    [attachment, setAttachment] = useState(''),
    [toolbar, setToolbar] = useState(''),
    [error, setError] = useState(null),
    [sending, setSending] = useState(false)
  const pending = useRef(null)
  const toast = useToast((s) => s.show)
  const threads = live
    ? (conversations.data ?? []).map((item) => ({
        id: item._id,
        customer: item.sender,
        channel: 'Instagram',
        paused: item.paused,
        unread: 0,
        messages: [],
        updatedAt: item.updatedAt,
      }))
    : local
  const nameFor = (id) =>
    live ? id : (customers.find((c) => c.id === id)?.name ?? 'Mijoz')
  const filtered = threads.filter((t) => {
    if (
      ![nameFor(t.customer), t.messages.at(-1)?.text ?? ''].some((s) =>
        s.toLowerCase().includes(query.toLowerCase()),
      )
    )
      return false
    if (filter === 'Barchasi') return true
    if (filter === 'O‘qilmagan') return t.unread > 0
    if (filter === 'Javobsiz') return t.messages.at(-1)?.direction === 'inbound'
    if (filter === 'AI javob bergan')
      return t.messages.some((m) => m.direction === 'outbound' && !m.operator)
    if (filter === 'Operator javob bergan')
      return t.messages.some((m) => m.operator)
    return t.channel === filter
  })
  const thread = filtered.find((t) => t.id === selected) ?? filtered[0],
    id = thread?.id
  const customer = customers.find((c) => c.id === thread?.customer)
  const historyLoader = useCallback(
    () => messageService.history(account, id),
    [account, id],
  )
  const history = useRequest(historyLoader, live && Boolean(account && id))
  const messages = live
    ? (history.data ?? [])
        .slice()
        .reverse()
        .map((m) => ({ ...m, id: m._id, date: m.createdAt }))
    : (thread?.messages ?? [])
  const customerOrders = live
    ? []
    : orders.filter((o) => o.customer === thread?.customer)
  const updateThread = (changes) =>
    mutate((list) => list.map((t) => (t.id === id ? { ...t, ...changes } : t)))
  function selectThread(item) {
    setSelected(item.id)
    setMobile(true)
    setText('')
    setError(null)
    setAttachment('')
    pending.current = null
    if (!live)
      mutate((list) =>
        list.map((t) => (t.id === item.id ? { ...t, unread: 0 } : t)),
      )
  }
  async function pause() {
    try {
      if (live) {
        await messageService.pause(account, id, !thread.paused)
        conversations.retry()
      } else updateThread({ paused: !thread.paused })
      toast(thread.paused ? 'AI qayta yoqildi' : 'AI pauzaga olindi')
    } catch (reason) {
      setError(reason)
    }
  }
  async function send(e) {
    e.preventDefault()
    if ((!text.trim() && !attachment) || sending || !thread) return
    setSending(true)
    setError(null)
    try {
      if (live) {
        if (pending.current?.text !== text || pending.current?.id !== id)
          pending.current = { text, id, key: crypto.randomUUID() }
        await messageService.send(account, id, text.trim(), pending.current.key)
        history.retry()
        conversations.retry()
      } else
        updateThread({
          unread: 0,
          paused: true,
          messages: [
            ...thread.messages,
            {
              id: crypto.randomUUID(),
              text: text.trim(),
              image: attachment,
              direction: 'outbound',
              operator: true,
              status: 'Namuna',
              date: new Date().toISOString(),
            },
          ],
        })
      pending.current = null
      setText('')
      setAttachment('')
    } catch (reason) {
      setError(reason)
    } finally {
      setSending(false)
    }
  }
  function upload(e) {
    const file = e.target.files?.[0]
    if (!file) return
    if (
      !['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(
        file.type,
      ) ||
      file.size > 300000
    ) {
      setError('300 KB gacha JPG, PNG, GIF yoki WebP yuklang.')
      return
    }
    const reader = new FileReader()
    reader.onload = () => setAttachment(reader.result)
    reader.readAsDataURL(file)
  }
  return (
    <>
      <Heading
        title="Xabarlar"
        description="Suhbatlar, mijoz ma’lumotlari va operator javoblari."
        actions={<AccountSelect state={accounts} />}
      />
      {accounts.error && (
        <ErrorBox error={accounts.error} retry={accounts.retry} />
      )}
      {conversations.error && (
        <ErrorBox error={conversations.error} retry={conversations.retry} />
      )}
      {conversations.loading || accounts.loading ? (
        <Skeleton />
      ) : (
        <section className={'inbox-shell card ' + (mobile ? 'chat-open' : '')}>
          <div className="thread-list">
            <div className="thread-controls">
              <label className="filter-search">
                <Search size={16} />
                <input
                  aria-label="Suhbat qidirish"
                  placeholder="Suhbat qidirish…"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
              </label>
              <select
                aria-label="Xabar filtri"
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
              >
                {(live ? filters.slice(0, 2) : filters).map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </div>
            {!filtered.length && (
              <Empty
                text={
                  live && !account ? 'Instagram ulanmagan' : 'Suhbat topilmadi'
                }
              />
            )}
            {filtered.map((t, i) => {
              const Icon = platformIcons[t.channel] ?? MessageCircle
              return (
                <button
                  key={t.id}
                  className={'thread ' + (t.id === id ? 'active' : '')}
                  onClick={() => selectThread(t)}
                >
                  <Avatar name={nameFor(t.customer)} variant={i} />
                  <span>
                    <strong>{nameFor(t.customer)}</strong>
                    <small>
                      <Icon size={13} /> {t.messages.at(-1)?.text ?? t.channel}
                    </small>
                  </span>
                  <span className="thread-meta">
                    <small>
                      {time(t.messages.at(-1)?.date ?? t.updatedAt)}
                    </small>
                    {t.unread > 0 && <b>{t.unread}</b>}
                  </span>
                </button>
              )
            })}
          </div>
          <div className="chat-panel">
            {thread ? (
              <>
                <header className="chat-head">
                  <span className="chat-back">
                    <IconButton
                      icon={ArrowLeft}
                      label="Suhbatlar ro‘yxati"
                      onClick={() => setMobile(false)}
                    />
                  </span>
                  <Avatar name={nameFor(thread.customer)} />
                  <div>
                    <strong>{nameFor(thread.customer)}</strong>
                    <small>{thread.channel}</small>
                  </div>
                  <Button icon={Sparkles} onClick={pause}>
                    {thread.paused ? 'AI pauzada' : 'AI faol'}
                  </Button>
                </header>
                <div className="chat-log" aria-label="Xabarlar tarixi">
                  {history.loading ? (
                    <Skeleton />
                  ) : history.error ? (
                    <ErrorBox error={history.error} retry={history.retry} />
                  ) : messages.length ? (
                    messages.map((m) => (
                      <div key={m.id} className={'bubble ' + m.direction}>
                        {m.image && (
                          <img
                            src={m.image}
                            loading="lazy"
                            alt="Biriktirilgan rasm"
                          />
                        )}
                        {m.text}
                        <small>
                          {time(m.date)}{' '}
                          {m.direction === 'outbound' && (m.status ?? '')}
                        </small>
                      </div>
                    ))
                  ) : (
                    <Empty />
                  )}
                </div>
                <form className="composer" onSubmit={send}>
                  {error && <ErrorBox error={error} />}
                  <label className="sr-only" htmlFor="reply">
                    Xabar yozish
                  </label>
                  <textarea
                    id="reply"
                    maxLength={900}
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    placeholder="Xabar yozing…"
                    rows={2}
                  />
                  {attachment && (
                    <Button type="button" onClick={() => setAttachment('')}>
                      Biriktirilgan rasmni olib tashlash
                    </Button>
                  )}
                  <div className="composer-tools">
                    {!live && (
                      <label className="icon-button" title="Rasm biriktirish">
                        <ImagePlus size={18} />
                        <input
                          className="sr-only"
                          aria-label="Rasm biriktirish"
                          type="file"
                          accept="image/png,image/jpeg,image/webp,image/gif"
                          onChange={upload}
                        />
                      </label>
                    )}
                    <IconButton
                      icon={Smile}
                      label="Emoji qo‘shish"
                      onClick={() =>
                        setText((value) => (value + ' 😊').slice(0, 900))
                      }
                    />
                    <Button
                      type="button"
                      onClick={() => setToolbar(toolbar ? '' : 'templates')}
                    >
                      Shablon
                    </Button>
                    <Button
                      type="button"
                      icon={Sparkles}
                      disabled
                      title="AI javob loyihasi API ulanmagan"
                    >
                      AI draft
                    </Button>
                    <Button
                      kind="primary"
                      icon={Send}
                      disabled={sending || (!text.trim() && !attachment)}
                    >
                      {sending ? 'Yuborilmoqda' : 'Yuborish'}
                    </Button>
                  </div>
                  {toolbar && (
                    <div className="templates">
                      {samples.map((s) => (
                        <button
                          type="button"
                          key={s}
                          onClick={() => {
                            setText(s)
                            setToolbar('')
                          }}
                        >
                          {s}
                        </button>
                      ))}
                    </div>
                  )}
                </form>
              </>
            ) : (
              <Empty text="Suhbat tanlang." />
            )}
          </div>
          <ContactPanel
            thread={thread}
            customer={customer}
            customerOrders={customerOrders}
            name={thread ? nameFor(thread.customer) : ''}
            updateCustomers={updateCustomers}
            updateThread={updateThread}
          />
        </section>
      )}
    </>
  )
}

import { useState } from 'react'
import { CalendarDays, Copy, FileText, Plus, Sparkles } from 'lucide-react'
import { Badge, Button, Card, Empty, Field, Heading } from '../../components/ui'
import { date } from '../../utils/format'
import { useCollection, useToast } from '../../store'

const types = [
  'Instagram post',
  'Reels ssenariysi',
  'Telegram post',
  'Reklama matni',
  'Mahsulot tavsifi',
  'Aksiya matni',
  'Hashtaglar',
]
export function Content() {
  const [products] = useCollection('products'),
    [items, mutate] = useCollection('contentDrafts')
  const [editor, setEditor] = useState({
      type: types[0],
      product: '',
      language: 'UZ',
      tone: 'Samimiy',
      text: '',
      date: '',
    }),
    [calendar, setCalendar] = useState(false)
  const toast = useToast((s) => s.show)
  function save(event) {
    event.preventDefault()
    if (!editor.text.trim()) return
    const item = { ...editor, id: editor.id ?? crypto.randomUUID() }
    mutate((list) => [item, ...list.filter((x) => x.id !== item.id)])
    setEditor(item)
    toast('Kontent qoralamasi saqlandi')
  }
  return (
    <>
      <Heading
        title="AI Content Studio"
        description="Kontent qoralamalari va nashr kalendari."
        actions={
          <>
            <Button icon={CalendarDays} onClick={() => setCalendar(!calendar)}>
              {calendar ? 'Qoralamalar' : 'Kalendar'}
            </Button>
            <Button
              kind="primary"
              icon={Plus}
              onClick={() =>
                setEditor({
                  type: types[0],
                  product: '',
                  language: 'UZ',
                  tone: 'Samimiy',
                  text: '',
                  date: '',
                })
              }
            >
              Yangi kontent
            </Button>
          </>
        }
      />
      <div className="split-grid">
        <Card
          title="Kontent muharriri"
          action={<Badge tone="amber">AI generatsiyasi ulanmagan</Badge>}
        >
          <form onSubmit={save}>
            <div className="form-grid">
              {[
                ['type', 'Format', types],
                ['product', 'Mahsulot', ['', ...products.map((p) => p.name)]],
                ['language', 'Til', ['UZ', 'RU', 'EN']],
                ['tone', 'Uslub', ['Samimiy', 'Rasmiy', 'Reklama']],
              ].map(([key, label, options]) => (
                <Field key={key} label={label}>
                  <select
                    value={editor[key]}
                    onChange={(e) =>
                      setEditor({ ...editor, [key]: e.target.value })
                    }
                  >
                    {options.map((o) => (
                      <option key={o} value={o}>
                        {o || 'Tanlanmagan'}
                      </option>
                    ))}
                  </select>
                </Field>
              ))}
            </div>
            <Field
              label="Nashr sanasi"
              type="date"
              value={editor.date}
              onChange={(e) => setEditor({ ...editor, date: e.target.value })}
            />
            <Field label="Kontent matni">
              <textarea
                required
                maxLength={6000}
                rows="8"
                value={editor.text}
                onChange={(e) => setEditor({ ...editor, text: e.target.value })}
              />
            </Field>
            <div className="form-actions">
              <Button type="button" icon={Sparkles} disabled>
                AI generatsiya
              </Button>
              <Button
                type="button"
                icon={Copy}
                disabled={!editor.text}
                onClick={() =>
                  navigator.clipboard.writeText(editor.text).then(
                    () => toast('Nusxalandi'),
                    () => toast('Nusxalash imkoni bo‘lmadi', 'error'),
                  )
                }
              >
                Nusxalash
              </Button>
              <Button kind="primary">Saqlash</Button>
            </div>
          </form>
        </Card>
        <Card title={calendar ? 'Kontent kalendari' : 'Saqlangan kontent'}>
          {items.length ? (
            <ul className="item-list">
              {(calendar
                ? [...items]
                    .filter((x) => x.date)
                    .sort((a, b) => a.date.localeCompare(b.date))
                : items
              ).map((x) => (
                <li key={x.id}>
                  <FileText size={17} />
                  <span>
                    <button
                      className="text-button"
                      onClick={() => setEditor(x)}
                    >
                      {x.type}
                    </button>
                    <small>{x.date ? date(x.date) : x.text.slice(0, 60)}</small>
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <Empty />
          )}
        </Card>
      </div>
    </>
  )
}

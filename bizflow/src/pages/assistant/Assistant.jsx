import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  BookOpen,
  Copy,
  Paperclip,
  Plus,
  RotateCcw,
  Send,
  Sparkles,
  Trash2,
} from 'lucide-react'
import { Badge, Button, Card, Empty, Field, Heading } from '../../components/ui'
import { useCollection, useToast } from '../../store'

const prompts = [
  'Bugun qancha savdo qildim?',
  'Qaysi mahsulot ko‘p sotildi?',
  'Qaysi mahsulotlar tugayapti?',
  'Qancha yangi mijoz keldi?',
  'Savdolarni qanday oshirish mumkin?',
]
export function Assistant() {
  const [drafts, mutate] = useCollection('assistantDrafts')
  const [selected, setSelected] = useState(''),
    [text, setText] = useState(''),
    [file, setFile] = useState('')
  const toast = useToast((s) => s.show)
  const draft = drafts.find((item) => item.id === selected)
  function save(event) {
    event.preventDefault()
    if (!text.trim()) return
    const item = {
      id: draft?.id ?? crypto.randomUUID(),
      text: text.trim(),
      file,
      time: new Date().toISOString(),
    }
    mutate((list) => [item, ...list.filter((x) => x.id !== item.id)])
    setSelected(item.id)
    toast('Savol qoralama sifatida saqlandi')
  }
  function select(item) {
    setSelected(item?.id ?? '')
    setText(item?.text ?? '')
    setFile(item?.file ?? '')
  }
  return (
    <>
      <Heading
        title="AI Assistant"
        description="Biznes tahlili va savdo savollari uchun ish maydoni."
        actions={
          <Link className="button secondary" to="/app/knowledge">
            <BookOpen size={17} /> Bilimlar bazasi
          </Link>
        }
      />
      <div className="ai-layout">
        <Card
          title="Chat tarixi"
          action={
            <Button icon={Plus} onClick={() => select(null)}>
              Yangi chat
            </Button>
          }
        >
          {drafts.length ? (
            <ul className="item-list">
              {drafts.map((x) => (
                <li key={x.id}>
                  <button className="text-button" onClick={() => select(x)}>
                    {x.text.slice(0, 45)}
                  </button>
                  <Button
                    icon={Trash2}
                    aria-label="Qoralamani o‘chirish"
                    onClick={() => {
                      mutate((list) => list.filter((row) => row.id !== x.id))
                      if (selected === x.id) select(null)
                    }}
                  />
                </li>
              ))}
            </ul>
          ) : (
            <Empty text="Saqlangan savol yo‘q" />
          )}
        </Card>
        <Card
          title="Biznes yordamchisi"
          action={<Badge tone="amber">AI tahlili ulanmagan</Badge>}
        >
          <div className="assistant-intro">
            <span className="metric-icon purple">
              <Sparkles size={25} />
            </span>
            <h2>Biznesingiz haqida savol yozing</h2>
            <p>Savolni qoralama sifatida saqlashingiz mumkin.</p>
            <div className="prompt-grid">
              {prompts.map((p) => (
                <Button key={p} onClick={() => setText(p)}>
                  {p}
                </Button>
              ))}
            </div>
          </div>
          <form onSubmit={save}>
            <Field label="Savol">
              <textarea
                required
                maxLength={2000}
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Biznesingiz bo‘yicha savol yozing…"
              />
            </Field>
            {file && (
              <p className="notice">
                Tanlangan fayl: {file}. Fayl serverga yuklanmaydi.
              </p>
            )}
            <div className="form-actions">
              <label className="button secondary">
                <Paperclip size={16} /> Fayl
                <input
                  type="file"
                  className="sr-only"
                  onChange={(e) => setFile(e.target.files?.[0]?.name ?? '')}
                />
              </label>
              <Button
                type="button"
                icon={RotateCcw}
                disabled
                title="AI tahlili API kerak"
              >
                Qayta generatsiya
              </Button>
              <Button
                type="button"
                icon={Copy}
                disabled={!text}
                onClick={() =>
                  navigator.clipboard.writeText(text).then(
                    () => toast('Nusxalandi'),
                    () => toast('Nusxalash imkoni bo‘lmadi', 'error'),
                  )
                }
              >
                Nusxalash
              </Button>
              <Button kind="primary" icon={Send}>
                Qoralamani saqlash
              </Button>
            </div>
          </form>
        </Card>
      </div>
    </>
  )
}

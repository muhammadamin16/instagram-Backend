import { useState } from 'react'
import { Button, ErrorBox, Field } from '../../components/ui'

export function RuleForm({ initial, onSave, isLive }) {
  const [rules, setRules] = useState(initial),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(null)
  async function submit(e) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      const { comments, direct, privateReply } = rules
      const clean = (value) =>
        (Array.isArray(value) ? value : value.split(','))
          .map((s) => s.trim())
          .filter(Boolean)
      await onSave({
        comments,
        direct,
        privateReply,
        keywords: clean(rules.keywords),
        blockedWords: clean(rules.blockedWords),
        ...(!isLive
          ? {
              target: rules.target ?? 'all',
              post: rules.post ?? '',
              approve: rules.approve ?? false,
            }
          : {}),
      })
    } catch (reason) {
      setError(reason)
    } finally {
      setBusy(false)
    }
  }
  return (
    <form onSubmit={submit}>
      {error && <ErrorBox error={error} />}
      {!isLive && (
        <>
          <Field label="Postlar">
            <select
              value={rules.target ?? 'all'}
              onChange={(e) => setRules({ ...rules, target: e.target.value })}
            >
              <option value="all">Barcha postlar</option>
              <option value="post">Bitta post</option>
              <option value="reels">Reels</option>
            </select>
          </Field>
          {rules.target === 'post' && (
            <Field
              label="Post identifikatori"
              required
              value={rules.post ?? ''}
              onChange={(e) => setRules({ ...rules, post: e.target.value })}
            />
          )}
        </>
      )}
      {[
        ['comments', 'Kommentariyaga javob berish'],
        ['direct', 'Direct avtomatizatsiyasi'],
        ['privateReply', 'Ruxsat etilgan shaxsiy javob'],
        ...(!isLive ? [['approve', 'Operator tasdig‘i kerak']] : []),
      ].map(([key, label]) => (
        <label className="check" key={key}>
          <input
            type="checkbox"
            checked={Boolean(rules[key])}
            onChange={(e) => setRules({ ...rules, [key]: e.target.checked })}
          />
          {label}
        </label>
      ))}
      {[
        ['keywords', 'Kalit so‘zlar'],
        ['blockedWords', 'Bloklangan so‘zlar'],
      ].map(([key, label]) => (
        <Field
          key={key}
          label={label}
          placeholder="Narxi, Qancha, Цена, Price"
          value={Array.isArray(rules[key]) ? rules[key].join(', ') : rules[key]}
          onChange={(e) => setRules({ ...rules, [key]: e.target.value })}
        />
      ))}
      <Button kind="primary" disabled={busy}>
        {busy ? 'Saqlanmoqda' : 'Qoidalarni saqlash'}
      </Button>
    </form>
  )
}

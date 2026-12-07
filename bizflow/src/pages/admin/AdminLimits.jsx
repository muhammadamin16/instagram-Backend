import { useState } from 'react'
import { Button, Card, Field, Heading } from '../../components/ui'
import { useSetting, useToast } from '../../store'

export function AdminLimits() {
  const [limit, setLimit] = useSetting('adminLimit', 100000)
  const [draft, setDraft] = useState(limit)
  const toast = useToast((state) => state.show)

  function save(event) {
    event.preventDefault()
    setLimit(Number(draft))
    toast('Limit qoralamasi saqlandi')
  }

  return (
    <>
      <Heading
        title="AI limitlari"
        description="Ushbu qoralama faqat demo ish maydoniga tegishli."
      />
      <Card title="AI limiti qoralamasi">
        <form onSubmit={save}>
          <Field
            label="Limit (mikroUSD)"
            type="number"
            min="0"
            max="1000000000"
            required
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
          />
          <Button type="submit">Saqlash</Button>
        </form>
      </Card>
    </>
  )
}

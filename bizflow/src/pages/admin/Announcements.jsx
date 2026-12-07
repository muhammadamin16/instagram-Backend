import { useState } from 'react'
import { Button, Card, Field, Heading } from '../../components/ui'
import { useSetting, useToast } from '../../store'

export function Announcements() {
  const [saved, save] = useSetting('adminAnnouncement', '')
  const [draft, setDraft] = useState(saved)
  const toast = useToast((state) => state.show)

  return (
    <>
      <Heading title="Tizim bildirishnomalari" />
      <Card title="E’lon qoralamasi">
        <Field label="Matn">
          <textarea
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
          />
        </Field>
        <Button
          onClick={() => {
            save(draft)
            toast('Qoralama saqlandi')
          }}
        >
          Saqlash
        </Button>
      </Card>
    </>
  )
}

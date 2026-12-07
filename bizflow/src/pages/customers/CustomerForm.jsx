import { z } from 'zod'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Button, Field, Modal } from '../../components/ui'

export const customerStatuses = [
  'Yangi',
  'Doimiy',
  'VIP',
  'Potensial',
  'Faol emas',
]

const string = (min = 0) => z.string().trim().min(min, 'Maydonni to‘ldiring')

const customerSchema = z.object({
  name: string(2),
  phone: string(7),
  email: z.union([z.email('Emailni tekshiring'), z.literal('')]),
  instagram: string(),
  telegram: string(),
  status: z.enum(customerStatuses),
  tags: string(),
  notes: string(),
})

export function CustomerForm({ item, onClose, onSave }) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(customerSchema),
    defaultValues: { ...item, tags: item.tags.join(', ') },
  })
  return (
    <Modal
      title={item.id ? 'Mijozni tahrirlash' : 'Mijoz qo‘shish'}
      onClose={onClose}
    >
      <form
        onSubmit={handleSubmit((data) => {
          onSave({
            ...data,
            id: item.id ?? crypto.randomUUID(),
            tags: data.tags
              .split(',')
              .map((s) => s.trim())
              .filter(Boolean),
          })
          onClose()
        })}
        noValidate
      >
        <div className="form-grid">
          {[
            ['name', 'Ism va familiya'],
            ['phone', 'Telefon'],
            ['email', 'Email'],
            ['instagram', 'Instagram username'],
            ['telegram', 'Telegram username'],
            ['tags', 'Teglar'],
            ['notes', 'Ichki izoh'],
          ].map(([name, label]) => (
            <Field
              key={name}
              label={label}
              error={errors[name]?.message}
              {...register(name)}
            />
          ))}
        </div>
        <Field label="Kategoriya">
          <select {...register('status')}>
            {customerStatuses.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </Field>
        <div className="form-actions">
          <Button kind="primary">Saqlash</Button>
        </div>
      </form>
    </Modal>
  )
}

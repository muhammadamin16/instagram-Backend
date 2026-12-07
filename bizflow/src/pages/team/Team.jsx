import { useState } from 'react'
import { Plus } from 'lucide-react'
import {
  Avatar,
  Badge,
  Button,
  Card,
  Confirm,
  Empty,
  Field,
  Heading,
  Modal,
} from '../../components/ui'
import { date } from '../../utils/format'
import { useCollection, useSetting, useToast } from '../../store'
import { live } from '../../services/api'
import { roles } from '../../mocks/data'

const permissions = [
  'Buyurtmalarni ko‘rish',
  'Buyurtma yaratish',
  'Mahsulotlarni boshqarish',
  'Mijozlarni boshqarish',
  'Xabarlarga javob berish',
  'Moliyaviy ma’lumotlarni ko‘rish',
  'AI sozlamalarini boshqarish',
  'Xodimlarni boshqarish',
]
export function Team() {
  const [members, update] = useCollection('team'),
    [rules, saveRules] = useSetting('teamPermissions', {})
  const [editor, setEditor] = useState(null),
    [remove, setRemove] = useState(null)
  const toast = useToast((s) => s.show)
  function save(e) {
    e.preventDefault()
    const item = {
      ...editor,
      id: editor.id ?? crypto.randomUUID(),
      status: 'Faol',
    }
    update((list) =>
      editor.id
        ? list.map((x) => (x.id === item.id ? item : x))
        : [...list, item],
    )
    setEditor(null)
    toast('Jamoa qoralamasi saqlandi')
  }
  return (
    <>
      <Heading
        title="Jamoa"
        description="Xodimlar va rollar bo‘yicha ruxsatlar."
        actions={
          <Button
            icon={Plus}
            kind="primary"
            disabled={live}
            onClick={() =>
              setEditor({ name: '', email: '', phone: '', role: 'Employee' })
            }
          >
            Xodim qo‘shish
          </Button>
        }
      />
      <p className="notice">
        Jamoa sozlamalari brauzerda saqlanadi. Backend ruxsatni ushbu tanlovlar
        asosida bermaydi.
      </p>
      {live ? (
        <Empty text="Jamoa API ulanmagan." />
      ) : (
        <>
          <Card>
            {members.length ? (
              <div className="table-scroll">
                <table>
                  <thead>
                    <tr>
                      {[
                        'Ism',
                        'Email',
                        'Telefon',
                        'Rol',
                        'Status',
                        'Oxirgi faollik',
                        'Buyurtmalar',
                        'Javoblar',
                        'Amallar',
                      ].map((s) => (
                        <th key={s}>{s}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {members.map((member, i) => (
                      <tr key={member.id}>
                        <td>
                          <span className="table-person">
                            <Avatar name={member.name} variant={i} />
                            {member.name}
                          </span>
                        </td>
                        <td>{member.email}</td>
                        <td>{member.phone}</td>
                        <td>
                          <Badge tone="purple">{member.role}</Badge>
                        </td>
                        <td>{member.status}</td>
                        <td>{date(member.date)}</td>
                        <td>—</td>
                        <td>—</td>
                        <td>
                          <Button onClick={() => setEditor(member)}>
                            Tahrirlash
                          </Button>
                          {member.role !== 'Owner' && (
                            <Button onClick={() => setRemove(member)}>
                              Olib tashlash
                            </Button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <Empty />
            )}
          </Card>
          <Card title="Rol huquqlari">
            <div className="table-scroll">
              <table>
                <thead>
                  <tr>
                    <th>Huquq</th>
                    {roles.map((r) => (
                      <th key={r}>{r}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {permissions.map((p) => (
                    <tr key={p}>
                      <td>{p}</td>
                      {roles.map((r) => (
                        <td key={r}>
                          <input
                            type="checkbox"
                            aria-label={r + ' · ' + p}
                            disabled={r === 'Owner'}
                            checked={r === 'Owner' || Boolean(rules[r]?.[p])}
                            onChange={(e) =>
                              saveRules({
                                ...rules,
                                [r]: { ...rules[r], [p]: e.target.checked },
                              })
                            }
                          />
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </>
      )}
      {editor && (
        <Modal title="Xodim ma’lumotlari" onClose={() => setEditor(null)}>
          <form onSubmit={save}>
            {[
              ['name', 'Ism', 'text'],
              ['email', 'Email', 'email'],
              ['phone', 'Telefon', 'tel'],
            ].map(([key, label, type]) => (
              <Field
                key={key}
                label={label}
                type={type}
                required={key !== 'phone'}
                value={editor[key]}
                onChange={(e) =>
                  setEditor({ ...editor, [key]: e.target.value })
                }
              />
            ))}
            <Field label="Rol">
              <select
                value={editor.role}
                onChange={(e) => setEditor({ ...editor, role: e.target.value })}
              >
                {roles.map((role) => (
                  <option key={role}>{role}</option>
                ))}
              </select>
            </Field>
            <Button kind="primary">Saqlash</Button>
          </form>
        </Modal>
      )}
      {remove && (
        <Confirm
          title="Xodimni olib tashlash"
          onCancel={() => setRemove(null)}
          onConfirm={() => {
            update((list) => list.filter((x) => x.id !== remove.id))
            setRemove(null)
            toast('Xodim olib tashlandi')
          }}
        />
      )}
    </>
  )
}

import { useCallback, useState } from 'react'
import {
  Badge,
  Button,
  Card,
  Empty,
  ErrorBox,
  Heading,
  Skeleton,
} from '../../components/ui'
import { useRequest } from '../../hooks/useRequest'
import { live, platformService } from '../../services/api'

const pageSize = 30

export function AdminUsers() {
  const [offset, setOffset] = useState(0)
  const load = useCallback(
    () => platformService.users(pageSize, offset),
    [offset],
  )
  const state = useRequest(load, live)
  const users = state.data ?? []

  return (
    <>
      <Heading
        title="Foydalanuvchilar"
        description="Ro‘yxatdan o‘tgan akkauntlar, telefon tasdiqlovi va rollar."
      />
      <Card>
        {!live ? (
          <Empty text="Foydalanuvchilarni ko‘rish uchun backendni ulang." />
        ) : state.loading ? (
          <Skeleton />
        ) : state.error ? (
          <ErrorBox error={state.error} retry={state.retry} />
        ) : users.length ? (
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Ism</th>
                  <th>Email</th>
                  <th>Rol</th>
                  <th>Telefon tasdiqlovi</th>
                </tr>
              </thead>
              <tbody>
                {users.map((user) => (
                  <tr key={user.id}>
                    <td>{user.name}</td>
                    <td>{user.email}</td>
                    <td>{user.role}</td>
                    <td>
                      <Badge tone={user.phoneVerified ? 'green' : 'amber'}>
                        {user.phoneVerified ? 'Tasdiqlangan' : 'Tasdiqlanmagan'}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <Empty text="Foydalanuvchilar topilmadi." />
        )}
        {live && (
          <div className="form-actions">
            <Button
              disabled={!offset || state.loading}
              onClick={() => setOffset(offset - pageSize)}
            >
              Oldingi
            </Button>
            <Button
              disabled={users.length < pageSize || state.loading}
              onClick={() => setOffset(offset + pageSize)}
            >
              Keyingi
            </Button>
          </div>
        )}
      </Card>
    </>
  )
}

import { useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { z } from 'zod'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { ArrowLeft, Plus, Trash2 } from 'lucide-react'
import {
  Button,
  Card,
  Empty,
  ErrorBox,
  Field,
  Heading,
} from '../../components/ui'
import { date, money, number, total } from '../../utils/format'
import { useCollection, useToast } from '../../store'
import { channels } from '../../mocks/data'
import { live } from '../../services/api'
import { Inactive } from '../../components/Inactive'

const payments = ['Naqd', 'Karta', 'Click', 'Payme', 'Bank o‘tkazmasi']
const string = (min = 0) => z.string().trim().min(min, 'Maydonni to‘ldiring')
const positive = z.coerce.number().min(0, 'Manfiy qiymat kiritmang')

const personDefault = {
  name: '',
  phone: '',
  email: '',
  instagram: '',
  telegram: '',
  status: 'Yangi',
  tags: [],
  notes: '',
}

const orderSchema = z.object({
  customer: string(1),
  channel: z.enum(channels),
  payment: z.enum(payments),
  discount: positive,
  shipping: positive,
  address: string(3),
  note: string(),
  assignee: string(),
})
export function OrderEdit({ editing = false }) {
  const params = useParams(),
    [search] = useSearchParams(),
    navigate = useNavigate()
  const [orders, change] = useCollection('orders'),
    [customers, changeCustomers] = useCollection('customers'),
    [products] = useCollection('products')
  const current = editing ? orders.find((o) => o.id === params.id) : null
  const [lines, setLines] = useState(current?.lines ?? []),
    [chosen, setChosen] = useState(''),
    [newName, setNewName] = useState(''),
    [newPhone, setNewPhone] = useState(''),
    [error, setError] = useState(null)
  const toast = useToast((s) => s.show)
  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(orderSchema),
    defaultValues: current ?? {
      customer: search.get('customer') ?? '',
      channel: 'Instagram',
      payment: 'Naqd',
      discount: 0,
      shipping: 0,
      address: '',
      note: '',
      assignee: '',
    },
  })
  const amount = total({
    lines,
    shipping: watch('shipping'),
    discount: watch('discount'),
  })
  function addLine() {
    const product = products.find((p) => p.id === chosen)
    if (!product) return
    setLines(
      lines.some((line) => line.product === chosen)
        ? lines.map((line) =>
            line.product === chosen ? { ...line, qty: line.qty + 1 } : line,
          )
        : [
            ...lines,
            {
              product: chosen,
              qty: 1,
              price: product.price - product.discount,
            },
          ],
    )
    setChosen('')
  }
  function save(values) {
    if (!lines.length) {
      setError('Kamida bitta mahsulot tanlang.')
      return
    }
    if (
      values.customer === 'new' &&
      (!newName.trim() || newPhone.trim().length < 7)
    ) {
      setError('Yangi mijoz ismi va telefonini kiriting.')
      return
    }
    if (values.customer === 'new') {
      const id = crypto.randomUUID()
      changeCustomers((list) => [
        ...list,
        { ...personDefault, id, name: newName.trim(), phone: newPhone.trim() },
      ])
      values.customer = id
    }
    const now = new Date().toISOString(),
      id =
        current?.id ??
        String(Math.max(1000, ...orders.map((o) => Number(o.id) || 0)) + 1)
    const order = {
      ...(current ?? {
        id,
        date: now,
        status: 'Yangi',
        paid: false,
        history: [{ status: 'Yangi', date: now }],
      }),
      ...values,
      lines,
    }
    change((list) =>
      current
        ? list.map((item) => (item.id === id ? order : item))
        : [order, ...list],
    )
    toast('Buyurtma saqlandi')
    navigate('/app/orders/' + id)
  }
  if (live)
    return (
      <>
        <Heading title="Buyurtma" />
        {<Inactive />}
      </>
    )
  if (editing && !current) return <Empty text="Buyurtma topilmadi." />
  return (
    <>
      <Heading
        title={editing ? 'Buyurtmani tahrirlash' : 'Yangi buyurtma'}
        actions={
          <Link className="button secondary" to="/app/orders">
            <ArrowLeft size={16} /> Buyurtmalar
          </Link>
        }
      />
      <Card className="form-card">
        <form onSubmit={handleSubmit(save)} noValidate>
          {error && <ErrorBox error={error} />}
          <Field label="Mijoz" error={errors.customer?.message}>
            <select {...register('customer')}>
              <option value="">Tanlang</option>
              {customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
              <option value="new">+ Yangi mijoz</option>
            </select>
          </Field>
          {watch('customer') === 'new' && (
            <div className="form-grid">
              <Field
                label="Ism"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
              />
              <Field
                label="Telefon"
                value={newPhone}
                onChange={(e) => setNewPhone(e.target.value)}
              />
            </div>
          )}
          <div className="toolbar">
            <select
              aria-label="Mahsulot"
              value={chosen}
              onChange={(e) => setChosen(e.target.value)}
            >
              <option value="">Mahsulot tanlang</option>
              {products
                .filter((p) => p.status === 'Faol')
                .map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} · {money(p.price - p.discount)}
                  </option>
                ))}
            </select>
            <Button
              type="button"
              disabled={!chosen}
              icon={Plus}
              onClick={addLine}
            >
              Qo‘shish
            </Button>
          </div>
          <ul className="item-list">
            {lines.map((l) => (
              <li key={l.product}>
                <span>
                  {products.find((p) => p.id === l.product)?.name ?? '—'}
                  <small>{money(l.price)}</small>
                </span>
                <input
                  className="count-input"
                  min="1"
                  type="number"
                  aria-label="Mahsulot soni"
                  value={l.qty}
                  onChange={(e) =>
                    setLines(
                      lines.map((item) =>
                        item.product === l.product
                          ? {
                              ...item,
                              qty: Math.max(
                                1,
                                Math.trunc(Number(e.target.value) || 1),
                              ),
                            }
                          : item,
                      ),
                    )
                  }
                />
                <Button
                  type="button"
                  icon={Trash2}
                  aria-label="Qatorni o‘chirish"
                  onClick={() =>
                    setLines(lines.filter((x) => x.product !== l.product))
                  }
                />
              </li>
            ))}
          </ul>
          <div className="form-grid">
            <Field label="Savdo kanali">
              <select {...register('channel')}>
                {channels.map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </Field>
            <Field label="To‘lov turi">
              <select {...register('payment')}>
                {payments.map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </Field>
            {[
              ['discount', 'Chegirma', true],
              ['shipping', 'Yetkazib berish narxi', true],
              ['address', 'Manzil'],
              ['assignee', 'Mas’ul xodim'],
              ['note', 'Izoh'],
            ].map(([name, label, numeric]) => (
              <Field
                key={name}
                label={label}
                error={errors[name]?.message}
                type={numeric ? 'number' : 'text'}
                {...register(name)}
              />
            ))}
          </div>
          <div className="order-total">
            <strong>Jami {money(amount)}</strong>
            <Button kind="primary">Buyurtmani saqlash</Button>
          </div>
        </form>
      </Card>
    </>
  )
}

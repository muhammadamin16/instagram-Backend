import { useState } from 'react'
import { Boxes, Package, Truck } from 'lucide-react'
import {
  Badge,
  Button,
  Card,
  Empty,
  Field,
  Heading,
  Metric,
} from '../../components/ui'
import { date, money, number } from '../../utils/format'
import { useCollection, useToast } from '../../store'
import { live } from '../../services/api'
import { Inactive } from '../../components/Inactive'

export function Inventory() {
  const [products, update] = useCollection('products'),
    [log, append] = useCollection('inventoryLog')
  const [product, setProduct] = useState(''),
    [type, setType] = useState('in'),
    [qty, setQty] = useState(1)
  const toast = useToast((s) => s.show)
  function submit(e) {
    e.preventDefault()
    const item = products.find((p) => p.id === product),
      quantity = Number(qty)
    if (
      !item ||
      !Number.isSafeInteger(quantity) ||
      quantity < 1 ||
      (type === 'out' && quantity > item.stock)
    ) {
      toast('Mahsulot va miqdorni tekshiring', 'error')
      return
    }
    update((items) =>
      items.map((p) =>
        p.id === product
          ? { ...p, stock: p.stock + (type === 'in' ? quantity : -quantity) }
          : p,
      ),
    )
    append((items) => [
      {
        id: crypto.randomUUID(),
        product: item.name,
        type,
        quantity,
        date: new Date().toISOString(),
      },
      ...items,
    ])
    toast('Ombor operatsiyasi saqlandi')
  }
  return (
    <>
      <Heading
        title="Ombor"
        description="Qoldiq, kirim va chiqimlarni kuzating."
      />
      {live ? (
        inactive
      ) : (
        <>
          <div className="metric-grid">
            {[
              ['Mahsulotlar', products.length, Boxes],
              [
                'Ombor qiymati',
                money(products.reduce((s, p) => s + p.cost * p.stock, 0)),
                Package,
              ],
              [
                'Tugayotgan',
                products.filter((p) => p.stock > 0 && p.stock <= p.minimum)
                  .length,
                Truck,
              ],
              [
                'Tugagan',
                products.filter((p) => p.stock === 0).length,
                Package,
              ],
            ].map(([label, value, icon]) => (
              <Metric key={label} label={label} icon={icon} value={value} />
            ))}
          </div>
          <div className="split-grid">
            <Card title="Qoldiqlar">
              <ul className="item-list">
                {products.map((p) => (
                  <li key={p.id}>
                    <span>
                      {p.name}
                      <small>Minimum: {p.minimum}</small>
                    </span>
                    <Badge tone={p.stock <= p.minimum ? 'amber' : 'green'}>
                      {number(p.stock)} dona
                    </Badge>
                  </li>
                ))}
              </ul>
            </Card>
            <Card title="Kirim va chiqim">
              <form onSubmit={submit}>
                <Field label="Mahsulot">
                  <select
                    required
                    value={product}
                    onChange={(e) => setProduct(e.target.value)}
                  >
                    <option value="">Tanlang</option>
                    {products.map((p) => (
                      <option value={p.id} key={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="Operatsiya">
                  <select
                    value={type}
                    onChange={(e) => setType(e.target.value)}
                  >
                    <option value="in">Kirim</option>
                    <option value="out">Chiqim</option>
                  </select>
                </Field>
                <Field
                  label="Miqdor"
                  type="number"
                  min="1"
                  required
                  value={qty}
                  onChange={(e) => setQty(e.target.value)}
                />
                <Button kind="primary">Saqlash</Button>
              </form>
            </Card>
          </div>
          <Card title="Ombor operatsiyalari tarixi">
            {log.length ? (
              <ul className="item-list">
                {log.map((x) => (
                  <li key={x.id}>
                    <span>
                      {x.product}
                      <small>{date(x.date)}</small>
                    </span>
                    <strong>
                      {x.type === 'in' ? '+' : '−'}
                      {x.quantity}
                    </strong>
                  </li>
                ))}
              </ul>
            ) : (
              <Empty />
            )}
          </Card>
        </>
      )}
    </>
  )
}

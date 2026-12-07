import { ProductForm } from './ProductForm'
import { defaults, productSchema } from './productSchema'
import { useRequest } from '../../hooks/useRequest'
import { useCallback, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { z } from 'zod'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import {
  ArrowDownToLine,
  Copy,
  Grid2X2,
  List,
  Package,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react'
import {
  Badge,
  Button,
  Card,
  Confirm,
  Empty,
  ErrorBox,
  Field,
  Heading,
  Modal,
  Skeleton,
  statusTone,
} from '../../components/ui'
import { csv, money, number } from '../../utils/format'
import { useCollection, useToast } from '../../store'
import { integrationService, live, productService } from '../../services/api'
import { SearchField } from '../../components/forms/SearchField'

function parseCsv(source) {
  const rows = []
  let row = [],
    value = '',
    quoted = false
  const text = source.replace(/^\uFEFF/, '')
  for (let i = 0; i < text.length; i++) {
    const character = text[i]
    if (character === '"') {
      if (quoted && text[i + 1] === '"') {
        value += '"'
        i++
      } else quoted = !quoted
    } else if (character === ',' && !quoted) {
      row.push(value)
      value = ''
    } else if (character === '\n' && !quoted) {
      row.push(value.replace(/\r$/, ''))
      rows.push(row)
      row = []
      value = ''
    } else value += character
  }
  if (quoted) throw new Error('CSV qo‘shtirnoqlari yopilmagan')
  if (value || row.length) rows.push([...row, value.replace(/\r$/, '')])
  return rows
}
export function Products() {
  const [items, mutate] = useCollection('products')
  const [search] = useSearchParams()
  const [mode, setMode] = useState('table'),
    [query, setQuery] = useState(search.get('q') ?? ''),
    [filter, setFilter] = useState(''),
    [sort, setSort] = useState('name'),
    [edit, setEdit] = useState(null),
    [remove, setRemove] = useState(null),
    [failure, setFailure] = useState(null)
  const [account, setAccount] = useState('')
  const accounts = useRequest(integrationService.list, live)
  const connected = accounts.data?.filter((item) => item.connected) ?? []
  const id = account || connected[0]?._id
  const loader = useCallback(() => productService.list(id), [id])
  const catalog = useRequest(loader, live && Boolean(id))
  const toast = useToast((s) => s.show)
  const source = live
    ? (catalog.data ?? []).map((p) => ({
        ...defaults,
        ...p,
        id: p._id,
        sku: '—',
        category: '—',
        status: p.active ? 'Faol' : 'Arxiv',
      }))
    : items
  const entries = source
    .filter(
      (p) =>
        (!filter || p.status === filter) &&
        [p.name, p.sku, p.category].some((x) =>
          x.toLowerCase().includes(query.toLowerCase()),
        ),
    )
    .sort((a, b) =>
      sort === 'price'
        ? a.price - b.price
        : sort === 'stock'
          ? a.stock - b.stock
          : a.name.localeCompare(b.name),
    )
  async function save(item) {
    if (live) {
      const payload = {
        name: item.name,
        description: item.description,
        price: item.price,
        currency: 'UZS',
        active: item.status === 'Faol',
      }
      await (edit.id
        ? productService.update(id, item.id, payload)
        : productService.create(id, payload))
      catalog.retry()
    } else
      mutate((current) =>
        current.some((p) => p.id === item.id)
          ? current.map((p) => (p.id === item.id ? item : p))
          : [...current, item],
      )
    toast('Mahsulot saqlandi')
  }
  async function deleteItem() {
    try {
      if (live) {
        await productService.remove(id, remove.id)
        catalog.retry()
      } else mutate((current) => current.filter((p) => p.id !== remove.id))
      setRemove(null)
      toast('Mahsulot o‘chirildi')
    } catch (reason) {
      setFailure(reason)
      setRemove(null)
    }
  }
  const productRows = [
    ['Nomi', 'SKU', 'Kategoriya', 'Narxi', 'Qoldiq'],
    ...entries.map((p) => [p.name, p.sku, p.category, p.price, p.stock]),
  ]
  async function importFile(event) {
    const file = event.target.files?.[0]
    if (!file) return
    try {
      if (file.size > 500000) throw new Error('CSV hajmi 500 KB dan oshmasin')
      const [header, ...rows] = parseCsv(await file.text())
      if (header?.join(',') !== 'Nomi,SKU,Kategoriya,Narxi,Qoldiq')
        throw new Error('CSV sarlavhasini Eksport namunasiga moslang')
      const result = rows
        .filter((row) => row.some(Boolean))
        .map(([name, sku, category, price, stock]) => ({
          ...productSchema.parse({
            ...defaults,
            name,
            sku,
            category,
            price,
            stock,
          }),
          id: crypto.randomUUID(),
          images: [],
        }))
      mutate((current) => [...current, ...result])
      toast(result.length + ' mahsulot import qilindi')
    } catch (reason) {
      setFailure(reason)
    } finally {
      event.target.value = ''
    }
  }
  return (
    <>
      <Heading
        title="Mahsulotlar"
        description="Katalog, narxlar va mahsulot holatini boshqaring."
        actions={
          <>
            <Button
              icon={ArrowDownToLine}
              onClick={() => csv('bizflow-mahsulotlar.csv', productRows)}
            >
              CSV eksport
            </Button>
            {!live && (
              <label className="button secondary">
                CSV import
                <input
                  className="sr-only"
                  type="file"
                  accept=".csv,text/csv"
                  onChange={importFile}
                />
              </label>
            )}
            <Button
              icon={Plus}
              kind="primary"
              disabled={live && !id}
              onClick={() =>
                setEdit({
                  ...defaults,
                  sku: live ? '—' : '',
                  category: live ? '—' : '',
                })
              }
            >
              Mahsulot qo‘shish
            </Button>
          </>
        }
      />
      {accounts.error && (
        <ErrorBox error={accounts.error} retry={accounts.retry} />
      )}
      {failure && <ErrorBox error={failure} />}
      {live && connected.length > 0 && (
        <Field label="Instagram akkaunti">
          <select value={id} onChange={(e) => setAccount(e.target.value)}>
            {connected.map((a) => (
              <option key={a._id} value={a._id}>
                @{a.username}
              </option>
            ))}
          </select>
        </Field>
      )}
      <div className="toolbar">
        <SearchField value={query} onChange={setQuery} />
        <select
          aria-label="Mahsulot statusi"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
        >
          <option value="">Barcha statuslar</option>
          <option>Faol</option>
          <option>Arxiv</option>
        </select>
        <select
          aria-label="Saralash"
          value={sort}
          onChange={(e) => setSort(e.target.value)}
        >
          <option value="name">Nomi</option>
          <option value="price">Narxi</option>
          {!live && <option value="stock">Qoldiq</option>}
        </select>
        <div className="segments">
          <Button
            icon={List}
            className={mode === 'table' ? 'selected' : ''}
            onClick={() => setMode('table')}
          >
            Jadval
          </Button>
          <Button
            icon={Grid2X2}
            className={mode === 'grid' ? 'selected' : ''}
            onClick={() => setMode('grid')}
          >
            Kartalar
          </Button>
        </div>
      </div>
      {accounts.loading || catalog.loading ? (
        <Skeleton />
      ) : catalog.error ? (
        <ErrorBox error={catalog.error} retry={catalog.retry} />
      ) : !entries.length ? (
        <Empty
          text={
            live && !id ? 'Instagram akkauntini ulang.' : 'Mahsulot topilmadi.'
          }
        />
      ) : mode === 'grid' ? (
        <div className="feature-grid">
          {entries.map((p) => (
            <Card key={p.id} title={p.name} subtitle={p.category}>
              <div className="product-image">
                {p.images?.[0] ? (
                  <img src={p.images[0]} alt={p.name} loading="lazy" />
                ) : (
                  <Package size={34} />
                )}
              </div>
              <p>
                <strong>{money(p.price - p.discount)}</strong>
              </p>
              <p>{!live && `Qoldiq: ${p.stock} · Sotilgan: ${p.sold ?? 0}`}</p>
              <Badge tone={statusTone(p.status)}>{p.status}</Badge>
              <div className="form-actions">
                <Button icon={Pencil} onClick={() => setEdit(p)}>
                  Tahrirlash
                </Button>
                <Button icon={Trash2} onClick={() => setRemove(p)}>
                  O‘chirish
                </Button>
              </div>
            </Card>
          ))}
        </div>
      ) : (
        <Card>
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  {[
                    'Nomi',
                    'SKU',
                    'Kategoriya',
                    'Narxi',
                    ...(!live ? ['Qoldiq', 'Sotilgan'] : []),
                    'Status',
                    'Amallar',
                  ].map((x) => (
                    <th key={x}>{x}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {entries.map((p) => (
                  <tr key={p.id}>
                    <td className="strong">{p.name}</td>
                    <td>{p.sku}</td>
                    <td>{p.category}</td>
                    <td>{money(p.price - p.discount)}</td>
                    {!live && (
                      <>
                        <td>{p.stock}</td>
                        <td>{p.sold ?? 0}</td>
                      </>
                    )}
                    <td>
                      <Badge tone={statusTone(p.status)}>{p.status}</Badge>
                    </td>
                    <td>
                      <div className="row-actions">
                        <Button
                          icon={Pencil}
                          aria-label="Tahrirlash"
                          onClick={() => setEdit(p)}
                        />
                        {!live && (
                          <Button
                            icon={Copy}
                            aria-label="Nusxalash"
                            onClick={() =>
                              setEdit({
                                ...p,
                                id: undefined,
                                name: p.name + ' (nusxa)',
                                sku: p.sku + '-COPY',
                              })
                            }
                          />
                        )}
                        <Button
                          icon={Trash2}
                          aria-label="O‘chirish"
                          onClick={() => setRemove(p)}
                        />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
      {edit && (
        <ProductForm
          product={edit}
          limited={live}
          onSave={save}
          onClose={() => setEdit(null)}
        />
      )}
      {remove && (
        <Confirm
          title={remove.name + ' mahsulotini o‘chirish'}
          onCancel={() => setRemove(null)}
          onConfirm={deleteItem}
        />
      )}
    </>
  )
}

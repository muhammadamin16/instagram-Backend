import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Button, ErrorBox, Field, Modal } from '../../components/ui'
import { productSchema } from './productSchema'

export function ProductForm({ product, onClose, onSave, limited = false }) {
  const [images, setImages] = useState(product.images ?? [])
  const [error, setError] = useState(null)
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(productSchema), defaultValues: product })
  const fields = limited
    ? [
        ['name', 'Nomi'],
        ['description', 'Tavsif'],
        ['price', 'Sotish narxi'],
      ]
    : [
        ['name', 'Nomi'],
        ['category', 'Kategoriya'],
        ['sku', 'SKU'],
        ['cost', 'Sotib olish narxi'],
        ['price', 'Sotish narxi'],
        ['discount', 'Chegirma'],
        ['stock', 'Ombordagi soni'],
        ['minimum', 'Minimal qoldiq'],
        ['colors', 'Ranglar'],
        ['sizes', 'O‘lchamlar'],
        ['variants', 'Variantlar'],
        ['description', 'Tavsifi'],
      ]
  async function upload(event) {
    const files = [...event.target.files].filter(
      (file) =>
        ['image/png', 'image/jpeg', 'image/webp', 'image/gif'].includes(
          file.type,
        ) && file.size <= 300000,
    )
    if (files.length !== event.target.files.length) {
      setError('Har bir rasm 300 KB gacha bo‘lishi kerak.')
      return
    }
    const encoded = await Promise.all(
      files.slice(0, 3).map(
        (file) =>
          new Promise((resolve, reject) => {
            const reader = new FileReader()
            reader.onload = () => resolve(reader.result)
            reader.onerror = reject
            reader.readAsDataURL(file)
          }),
      ),
    ).catch(() => null)
    if (encoded) setImages(encoded)
    else setError('Rasmlarni o‘qib bo‘lmadi.')
  }
  async function save(values) {
    try {
      setError(null)
      await onSave({ ...values, images, id: product.id ?? crypto.randomUUID() })
      onClose()
    } catch (reason) {
      setError(reason)
    }
  }
  return (
    <Modal
      title={product.id ? 'Mahsulotni tahrirlash' : 'Mahsulot qo‘shish'}
      onClose={onClose}
    >
      <form onSubmit={handleSubmit(save)} noValidate>
        {error && <ErrorBox error={error} />}
        <div className="form-grid">
          {fields.map(([name, label]) => (
            <Field
              key={name}
              label={label}
              error={errors[name]?.message}
              type={
                ['cost', 'price', 'discount', 'stock', 'minimum'].includes(name)
                  ? 'number'
                  : 'text'
              }
              {...register(name)}
            />
          ))}
        </div>
        <Field label="Status">
          <select {...register('status')}>
            <option>Faol</option>
            <option>Arxiv</option>
          </select>
        </Field>
        {!limited && (
          <Field
            label="Rasmlar (3 tagacha)"
            type="file"
            multiple
            accept="image/png,image/jpeg,image/webp,image/gif"
            onChange={upload}
          />
        )}
        <div className="form-actions">
          <Button type="button" onClick={onClose}>
            Bekor qilish
          </Button>
          <Button kind="primary" disabled={isSubmitting}>
            Saqlash
          </Button>
        </div>
      </form>
    </Modal>
  )
}

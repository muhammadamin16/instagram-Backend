import { z } from 'zod'

const string = (min = 0) => z.string().trim().min(min, 'Maydonni to‘ldiring')
const positive = z.coerce.number().min(0, 'Manfiy qiymat kiritmang')
export const productSchema = z
  .object({
    name: string(1),
    description: string(),
    category: string(1),
    sku: string(1),
    cost: positive,
    price: positive,
    discount: positive,
    stock: positive.int(),
    minimum: positive.int(),
    colors: string(),
    sizes: string(),
    variants: string(),
    status: z.enum(['Faol', 'Arxiv']),
  })
  .refine((p) => p.discount <= p.price, {
    path: ['discount'],
    message: 'Chegirma narxdan oshmasin',
  })

export const defaults = {
  name: '',
  description: '',
  category: '',
  sku: '',
  cost: 0,
  price: 0,
  discount: 0,
  stock: 0,
  minimum: 0,
  colors: '',
  sizes: '',
  variants: '',
  status: 'Faol',
  images: [],
}

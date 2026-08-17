import { createCrudService } from '../shared/crud'

export type ProductRecord = {
  id?: string
  category_id: string
  name: string
  description?: string
  sku?: string
  product_type: 'INVENTARIABLE' | 'PLATO'
  price: number | string
  cost_price: number | string
  manage_stock: boolean
  stock: number | string
  min_stock: number | string
  active: boolean
}

export const productService = createCrudService<ProductRecord>('products')

export const productInitialState = {
  category_id: '',
  name: '',
  description: '',
  sku: '',
  product_type: 'INVENTARIABLE',
  price: '',
  cost_price: '',
  manage_stock: true,
  stock: '0',
  min_stock: '0',
}

export const productRequiredFields = ['category_id', 'name', 'product_type', 'price', 'cost_price']

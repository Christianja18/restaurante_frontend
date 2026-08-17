import { createCrudService } from '../shared/crud'
import { supabase } from '../../lib/supabase'

export type SaleRecord = {
  id?: string
  order_id?: string
  table_id?: string
  cashier_user_id: string
  subtotal: number | string
  discount?: number | string
  total: number | string
  total_cost: number | string
  profit: number | string
  status: 'COMPLETED' | 'CANCELLED'
}

export const saleService = createCrudService<SaleRecord>('sales')

export const getOrderAmounts = async (orderId: string) =>
  supabase.from('order_items').select('quantity, unit_price, unit_cost').eq('order_id', orderId).neq('status', 'CANCELADO')

export const completeOrderSale = (orderId: string, discount: number, paymentMethod: string, paymentAmount: number, reference: string) =>
  supabase.rpc('complete_order_sale', { p_order_id: orderId, p_discount: discount, p_payment_method: paymentMethod, p_payment_amount: paymentAmount, p_payment_reference: reference || null })

export const saleInitialState = {
  order_id: '',
  discount: '0',
  payment_method: 'EFECTIVO',
  payment_amount: '',
  payment_reference: '',
}

export const saleRequiredFields = ['order_id', 'payment_method', 'payment_amount']

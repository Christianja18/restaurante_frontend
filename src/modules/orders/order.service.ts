import { createCrudService } from '../shared/crud'
import { supabase } from '../../lib/supabase'

export type OrderRecord = {
  id?: string
  table_id: string
  source: 'VENDEDOR' | 'CLIENTE'
  status: 'PENDIENTE' | 'EN_PREPARACION' | 'LISTO' | 'ENTREGADO' | 'CANCELADO'
  notes?: string
  created_by?: string
}

export const orderService = createCrudService<OrderRecord>('orders')

export const createManualOrder = (tableId: string, items: { product_id: string; quantity: number }[], notes: string) =>
  supabase.rpc('create_manual_order', { p_table_id: tableId, p_items: items, p_notes: notes || null })

export const getOrderItems = (orderId: string) => supabase.from('order_items').select('product_id, quantity').eq('order_id', orderId)
export const updateManualOrder = (orderId: string, tableId: string, items: { product_id: string; quantity: number }[], notes: string) =>
  supabase.rpc('update_manual_order', { p_order_id: orderId, p_table_id: tableId, p_items: items, p_notes: notes || null })

export const orderInitialState = {
  table_id: '',
  source: 'VENDEDOR',
  status: 'PENDIENTE',
  notes: '',
}

export const orderRequiredFields = ['table_id']

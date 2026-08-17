import { supabase } from '../../lib/supabase'

export type KitchenOrder = {
  id: string
  order_number: number
  table_id: string | null
  status: string
  notes: string | null
  table?: { table_number: number } | null
  items: { id: string; product_name: string; quantity: number; notes: string | null }[]
}

export async function getKitchenOrders(): Promise<KitchenOrder[]> {
  const [{ data: orders, error: ordersError }, { data: items, error: itemsError }] = await Promise.all([
    supabase.from('orders').select('id, order_number, table_id, status, notes, tables(table_number)').in('status', ['PENDIENTE', 'EN_PREPARACION', 'LISTO']).order('created_at', { ascending: true }),
    supabase.from('order_items').select('id, order_id, product_name, quantity, notes').in('status', ['PENDIENTE', 'EN_PREPARACION', 'LISTO']),
  ])
  if (ordersError) throw ordersError
  if (itemsError) throw itemsError
  return (orders ?? []).map((order) => {
    const relatedTable = Array.isArray(order.tables) ? order.tables[0] : order.tables
    return { ...order, table: relatedTable, items: (items ?? []).filter((item) => item.order_id === order.id) }
  }) as unknown as KitchenOrder[]
}

export const updateKitchenOrderStatus = (orderId: string, status: string) =>
  supabase.from('orders').update({ status }).eq('id', orderId).select()

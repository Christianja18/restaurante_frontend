import { supabase } from '../../lib/supabase'

export type DashboardMetrics = {
  today: { sales: number; profit: number; orders: number; averageTicket: number }
  month: { sales: number; profit: number; salesCount: number; averageTicket: number }
  year: { sales: number; profit: number; salesCount: number }
  ordersByStatus: Record<string, number>
  tables: { total: number; occupied: number }
  products: { total: number; lowStock: number }
}

const sum = (values: number[]) => values.reduce((total, value) => total + value, 0)
const startOfDay = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate())

export async function getDashboardMetrics(canViewSales: boolean): Promise<DashboardMetrics> {
  const now = new Date()
  const dayStart = startOfDay(now)
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1)
  const yearStart = new Date(now.getFullYear(), 0, 1)

  const [ordersResult, tablesResult, productsResult, salesResult] = await Promise.all([
    supabase.from('orders').select('status, created_at'),
    supabase.from('tables').select('status, active'),
    supabase.from('products').select('stock, min_stock, manage_stock, active'),
    canViewSales
      ? supabase.from('sales').select('total, profit, status, sold_at').eq('status', 'COMPLETED').gte('sold_at', yearStart.toISOString())
      : Promise.resolve({ data: [], error: null }),
  ])

  if (ordersResult.error) throw ordersResult.error
  if (tablesResult.error) throw tablesResult.error
  if (productsResult.error) throw productsResult.error
  if (salesResult.error) throw salesResult.error

  const orders = ordersResult.data ?? []
  const sales = salesResult.data ?? []
  const todaySales = sales.filter((sale) => new Date(sale.sold_at) >= dayStart)
  const monthSales = sales.filter((sale) => new Date(sale.sold_at) >= monthStart)
  const todayOrders = orders.filter((order) => new Date(order.created_at) >= dayStart)
  const ordersByStatus = orders.reduce<Record<string, number>>((result, order) => {
    result[order.status] = (result[order.status] ?? 0) + 1
    return result
  }, {})
  const tableRows = tablesResult.data ?? []
  const productRows = productsResult.data ?? []
  const average = (rows: { total: number | string }[]) => rows.length ? sum(rows.map((row) => Number(row.total))) / rows.length : 0

  return {
    today: { sales: sum(todaySales.map((sale) => Number(sale.total))), profit: sum(todaySales.map((sale) => Number(sale.profit))), orders: todayOrders.length, averageTicket: average(todaySales) },
    month: { sales: sum(monthSales.map((sale) => Number(sale.total))), profit: sum(monthSales.map((sale) => Number(sale.profit))), salesCount: monthSales.length, averageTicket: average(monthSales) },
    year: { sales: sum(sales.map((sale) => Number(sale.total))), profit: sum(sales.map((sale) => Number(sale.profit))), salesCount: sales.length },
    ordersByStatus,
    tables: { total: tableRows.filter((table) => table.active).length, occupied: tableRows.filter((table) => table.active && table.status === 'OCUPADA').length },
    products: { total: productRows.filter((product) => product.active).length, lowStock: productRows.filter((product) => product.active && product.manage_stock && Number(product.stock) <= Number(product.min_stock)).length },
  }
}

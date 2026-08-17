import { useEffect, useState } from 'react'
import { getKitchenOrders, updateKitchenOrderStatus, type KitchenOrder } from './kitchen.service'

const columns = [
  { status: 'PENDIENTE', label: 'Pendientes' },
  { status: 'EN_PREPARACION', label: 'En preparación' },
  { status: 'LISTO', label: 'Listos' },
]

export function Kitchen({ refreshToken = 0 }: { refreshToken?: number }) {
  const [orders, setOrders] = useState<KitchenOrder[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [updating, setUpdating] = useState<string>()

  useEffect(() => {
    let cancelled = false
    getKitchenOrders().then((data) => { if (!cancelled) setOrders(data) }).catch((reason: unknown) => { if (!cancelled) setError(reason instanceof Error ? reason.message : 'No se pudieron cargar los pedidos.') }).finally(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [refreshToken])

  const advance = async (order: KitchenOrder) => {
    const next = order.status === 'PENDIENTE' ? 'EN_PREPARACION' : order.status === 'EN_PREPARACION' ? 'LISTO' : 'ENTREGADO'
    setUpdating(order.id)
    const { error: updateError } = await updateKitchenOrderStatus(order.id, next)
    if (updateError) setError(updateError.message)
    else setOrders((current) => current.map((item) => item.id === order.id ? { ...item, status: next } : item).filter((item) => item.status !== 'ENTREGADO'))
    setUpdating(undefined)
  }

  return <section className="kitchen-page" aria-labelledby="kitchen-title"><div className="section-heading"><div><span className="eyebrow">Producción</span><h2 id="kitchen-title">Cocina</h2></div><span className="dashboard-live">Pedidos activos: {orders.length}</span></div>{loading && <p className="dashboard-state">Cargando pedidos...</p>}{error && <p className="alert error">{error}</p>}{!loading && !error && <div className="kitchen-columns">{columns.map((column) => <section className="kitchen-column" key={column.status}><h3>{column.label}<span>{orders.filter((order) => order.status === column.status).length}</span></h3>{orders.filter((order) => order.status === column.status).map((order) => <article className="kitchen-ticket" key={order.id}><header><strong>Pedido #{order.order_number}</strong><span>Mesa {order.table?.table_number ?? '—'}</span></header><ul>{order.items.map((item) => <li key={item.id}><strong>{item.quantity}×</strong><span>{item.product_name}</span></li>)}</ul>{order.notes && <p className="kitchen-notes">Nota: {order.notes}</p>}<button type="button" className="kitchen-action" onClick={() => void advance(order)} disabled={updating === order.id}>{updating === order.id ? 'Actualizando...' : order.status === 'PENDIENTE' ? 'Iniciar preparación' : order.status === 'EN_PREPARACION' ? 'Marcar listo' : 'Entregar pedido'}</button></article>)}{orders.filter((order) => order.status === column.status).length === 0 && <p className="kitchen-empty">No hay pedidos</p>}</section>)}</div>}</section>
}

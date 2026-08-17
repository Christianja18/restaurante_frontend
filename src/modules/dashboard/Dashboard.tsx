import { useEffect, useState } from 'react'
import { getDashboardMetrics, type DashboardMetrics } from './dashboard.service'

type DashboardProps = { sessionUser: { full_name?: string | null; email?: string | null; role_code?: string | null } | null; onSignOut: () => void; showMetrics?: boolean; refreshToken?: number }
const money = (value: number) => `S/ ${value.toFixed(2)}`

export function Dashboard({ sessionUser, onSignOut, showMetrics = true, refreshToken = 0 }: DashboardProps) {
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const canViewSales = sessionUser?.role_code === 'ADMIN' || sessionUser?.role_code === 'VENDEDOR'

  useEffect(() => {
    let cancelled = false
    getDashboardMetrics(canViewSales).then((data) => { if (!cancelled) setMetrics(data) }).catch((reason: unknown) => { if (!cancelled) setError(reason instanceof Error ? reason.message : 'No se pudo cargar el dashboard.') }).finally(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [canViewSales, refreshToken])

  return <>
    <header className="topbar"><div><span className="eyebrow">Sistema de restaurante</span><h1>Panel operativo</h1></div>{sessionUser && <div className="user-panel"><div><strong>{sessionUser.full_name || sessionUser.email}</strong><small>{sessionUser.role_code}</small></div><button type="button" className="secondary-button" onClick={onSignOut}>Cerrar sesión</button></div>}</header>
    {showMetrics && loading && <section className="dashboard-state">Cargando indicadores...</section>}
    {showMetrics && !loading && error && <section className="alert error">{error}</section>}
    {showMetrics && !loading && !error && metrics && <section className="dashboard-content" aria-label="Indicadores del restaurante">
      <div className="dashboard-heading"><div><span className="eyebrow">Resumen del negocio</span><h2>Hoy, este mes y este año</h2></div><span className="dashboard-live">Datos actuales</span></div>
      <div className="summary-grid"><Metric label="Ventas de hoy" value={money(metrics.today.sales)} tone="primary" /><Metric label="Ganancia de hoy" value={money(metrics.today.profit)} tone="success" /><Metric label="Pedidos de hoy" value={String(metrics.today.orders)} /><Metric label="Ticket promedio" value={money(metrics.today.averageTicket)} /></div>
      <div className="dashboard-panels">
        <Panel title="Rendimiento mensual"><Row label="Ventas del mes" value={money(metrics.month.sales)} /><Row label="Ganancia del mes" value={money(metrics.month.profit)} /><Row label="Número de ventas" value={String(metrics.month.salesCount)} /><Row label="Ticket promedio" value={money(metrics.month.averageTicket)} /></Panel>
        <Panel title="Rendimiento anual"><Row label="Ventas del año" value={money(metrics.year.sales)} /><Row label="Ganancia del año" value={money(metrics.year.profit)} /><Row label="Número de ventas" value={String(metrics.year.salesCount)} /></Panel>
        <Panel title="Operación"><Row label="Mesas ocupadas" value={`${metrics.tables.occupied} / ${metrics.tables.total}`} /><Row label="Productos activos" value={String(metrics.products.total)} /><Row label="Stock bajo" value={String(metrics.products.lowStock)} /><Row label="Pedidos pendientes" value={String(metrics.ordersByStatus.PENDIENTE ?? 0)} /></Panel>
      </div>
    </section>}
  </>
}

function Metric({ label, value, tone = '' }: { label: string; value: string; tone?: string }) { return <article className={`summary-card ${tone}`}><span>{label}</span><strong>{value}</strong></article> }
function Panel({ title, children }: { title: string; children: React.ReactNode }) { return <section className="dashboard-panel"><h3>{title}</h3><div className="dashboard-list">{children}</div></section> }
function Row({ label, value }: { label: string; value: string }) { return <div className="dashboard-row"><span>{label}</span><strong>{value}</strong></div> }

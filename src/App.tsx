import { useEffect, useRef, useState } from 'react'
import { supabase } from './lib/supabase'
import './App.css'
import { Dashboard } from './modules/dashboard/Dashboard'
import { Kitchen } from './modules/kitchen/Kitchen'
import { AuthForm, type AuthMode } from './modules/auth/AuthForm'
import { getSessionUser, signOutUser } from './modules/auth/auth.service'
import { FormField } from './modules/shared/FormField'
import { validateNumericFields, validateRequiredFields } from './modules/shared/validators'
import type { Alert, FormState, SessionUser } from './modules/shared/types'
import { tableInitialState, tableRequiredFields, tableService } from './modules/tables/table.service'
import { categoryInitialState, categoryRequiredFields, categoryService } from './modules/categories/category.service'
import { productInitialState, productRequiredFields, productService } from './modules/products/product.service'
import { profileInitialState, profileRequiredFields, profileService } from './modules/profiles/profile.service'
import { createManualOrder, getOrderItems, orderInitialState, orderRequiredFields, orderService, updateManualOrder } from './modules/orders/order.service'
import { completeOrderSale, getOrderAmounts, saleInitialState, saleRequiredFields, saleService } from './modules/sales/sale.service'
import { inventoryInitialState, inventoryRequiredFields, inventoryService } from './modules/inventory/inventory.service'

const baseFormMap = {
  tables: tableInitialState,
  categories: categoryInitialState,
  products: productInitialState,
  profiles: profileInitialState,
  orders: orderInitialState,
  sales: saleInitialState,
  inventory: inventoryInitialState,
} as const

const formServices = {
  tables: tableService,
  categories: categoryService,
  products: productService,
  profiles: profileService,
  orders: orderService,
  sales: saleService,
  inventory: inventoryService,
} as const

const requiredMap: Record<string, string[]> = {
  tables: tableRequiredFields,
  categories: categoryRequiredFields,
  products: productRequiredFields,
  profiles: profileRequiredFields,
  orders: orderRequiredFields,
  sales: saleRequiredFields,
  inventory: inventoryRequiredFields,
}

const fieldLabels: Record<string, string> = { table_number: 'Número de mesa', name: 'Nombre', category_id: 'Categoría', product_type: 'Tipo de producto', price: 'Precio', cost_price: 'Costo', table_id: 'Mesa', source: 'Origen', status: 'Estado', cashier_user_id: 'Cajero', subtotal: 'Subtotal', total: 'Total', total_cost: 'Costo total', profit: 'Ganancia', product_id: 'Producto', movement_type: 'Tipo de movimiento', quantity: 'Cantidad', stock_before: 'Stock anterior', stock_after: 'Stock posterior', full_name: 'Nombre completo', role_id: 'Rol' }
const numericFields = ['table_number', 'quantity', 'price', 'cost_price', 'stock', 'min_stock', 'subtotal', 'discount', 'total', 'total_cost', 'profit', 'stock_before', 'stock_after']
const movementLabels: Record<string, string> = { INITIAL: 'Inventario inicial', PURCHASE: 'Compra / entrada', SALE: 'Venta / salida', ADJUSTMENT_IN: 'Ajuste de entrada', ADJUSTMENT_OUT: 'Ajuste de salida', RETURN: 'Devolución' }

const menuItems = [
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'cocina', label: 'Cocina' },
  { id: 'operacion', label: 'Operación' },
  { id: 'catalogo', label: 'Catálogo' },
  { id: 'finanzas', label: 'Finanzas' },
  { id: 'administracion', label: 'Administración' },
] as const

const sectionOrderMap = {
  dashboard: [],
  cocina: [],
  operacion: ['tables', 'orders'],
  catalogo: ['categories', 'products'],
  finanzas: ['sales', 'inventory'],
  administracion: ['profiles'],
} as const

const recordColumns: Record<string, { key: string; label: string }[]> = {
  tables: [{ key: 'table_number', label: 'Mesa' }, { key: 'name', label: 'Nombre' }, { key: 'status', label: 'Estado' }, { key: 'active', label: 'Activo' }],
  categories: [{ key: 'name', label: 'Nombre' }, { key: 'active', label: 'Activo' }],
  products: [{ key: 'name', label: 'Nombre' }, { key: 'product_type', label: 'Tipo' }, { key: 'price', label: 'Precio' }, { key: 'stock', label: 'Stock' }, { key: 'active', label: 'Activo' }],
  profiles: [{ key: 'full_name', label: 'Nombre' }, { key: 'role_id', label: 'Rol' }, { key: 'active', label: 'Activo' }],
  orders: [{ key: 'order_number', label: 'N.º pedido' }, { key: 'table_id', label: 'Mesa' }, { key: 'source', label: 'Origen' }, { key: 'status', label: 'Estado' }],
  sales: [{ key: 'sale_number', label: 'N.º venta' }, { key: 'total', label: 'Total' }, { key: 'profit', label: 'Ganancia' }, { key: 'status', label: 'Estado' }],
  inventory: [{ key: 'product_id', label: 'Producto' }, { key: 'movement_type', label: 'Movimiento' }, { key: 'quantity', label: 'Cantidad' }, { key: 'stock_after', label: 'Stock final' }],
}

const referenceLabels: Record<string, string> = { table_id: 'tables', category_id: 'categories', product_id: 'products', order_id: 'orders', cashier_user_id: 'profiles', created_by: 'profiles', role_id: 'roles' }

function displayValue(key: string, value: unknown, records: Record<string, Record<string, unknown>[]>) {
  if (key === 'movement_type' && value) return movementLabels[String(value)] ?? String(value)
  const source = referenceLabels[key]
  if (source && value) {
    const item = (records[source] ?? []).find((row) => String(row.id) === String(value))
    if (item) return String(item.name ?? item.full_name ?? item.order_number ?? item.table_number ?? value)
  }
  return formatCell(value)
}

function RecordsList({ formName, rows, loading, error, onEdit, onDelete, deletingId, records }: { formName: string; rows: Record<string, unknown>[]; loading: boolean; error?: string; onEdit: (row: Record<string, unknown>) => void; onDelete: (id: string) => void; deletingId?: string; records: Record<string, Record<string, unknown>[]> }) {
  const columns = recordColumns[formName] ?? []

  return (
    <section className="records-card" aria-labelledby={`${formName}-records-title`}>
      <div className="card-header">
          <div>
            <h2 id={`${formName}-records-title`}>Registros realizados</h2>
            <span>{rows.length} registro{rows.length === 1 ? '' : 's'}</span>
        </div>
      </div>
      {loading && <p className="table-state">Cargando registros...</p>}
      {!loading && error && <p className="alert error">{error}</p>}
      {!loading && !error && rows.length === 0 && <p className="table-state">Todavía no hay registros en este módulo.</p>}
      {!loading && !error && rows.length > 0 && (
        <div className="table-wrapper">
          <table>
            <thead><tr>{columns.map((column) => <th key={column.key}>{column.label}</th>)}<th>Acciones</th></tr></thead>
            <tbody>
              {rows.map((row, index) => (
                <tr key={String(row.id ?? index)}>
                  {columns.map((column) => <td key={column.key}>{displayValue(column.key, row[column.key], records)}</td>)}
                  <td className="row-actions">
                    <button type="button" className="table-action edit" onClick={() => onEdit(row)} aria-label="Editar registro" title={formName === 'sales' ? 'Las ventas cerradas no se editan' : formName === 'orders' && row.status !== 'PENDIENTE' ? 'Solo se editan pedidos pendientes' : 'Editar registro'} disabled={formName === 'sales' || (formName === 'orders' && row.status !== 'PENDIENTE')}><Icon name="edit" /></button>
                    <button type="button" className="table-action delete" onClick={() => onDelete(String(row.id))} disabled={deletingId === String(row.id)} aria-label="Eliminar registro" title="Eliminar registro"><Icon name="trash" /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}

function referenceName(row: Record<string, unknown>) {
  if (row.name) return String(row.name)
  if (row.full_name) return String(row.full_name)
  if (row.order_number) return `Pedido #${row.order_number}`
  if (row.table_number) return `Mesa ${row.table_number}`
  return String(row.id)
}

function ReferenceField({ id, label, value, rows, onChange, required = false }: { id: string; label: string; value: string; rows: Record<string, unknown>[]; onChange: (value: string) => void; required?: boolean }) {
  const selected = rows.find((row) => String(row.id) === value)
  const [query, setQuery] = useState(selected ? referenceName(selected) : '')
  const [open, setOpen] = useState(false)
  const filtered = rows.filter((row) => referenceName(row).toLowerCase().includes(query.toLowerCase())).slice(0, 30)

  return <div className="field reference-field"><label htmlFor={id}>{label}{required && <span className="required"> *</span>}</label><div className="reference-control"><input id={id} value={value ? (query || (selected ? referenceName(selected) : '')) : ''} onChange={(event) => { setQuery(event.target.value); setOpen(true); if (!event.target.value) onChange('') }} onFocus={() => setOpen(true)} placeholder={`Buscar ${label.toLowerCase()}...`} autoComplete="off" required={required} /><span className="control-chevron" aria-hidden="true" />{open && <><button type="button" className="reference-backdrop" aria-label="Cerrar opciones" onClick={() => setOpen(false)} /><div className="reference-options" role="listbox">{filtered.length === 0 ? <p className="reference-empty">No se encontraron resultados</p> : filtered.map((row) => <button type="button" role="option" key={String(row.id)} className="reference-option" onClick={() => { onChange(String(row.id)); setQuery(referenceName(row)); setOpen(false) }}><strong>{referenceName(row)}</strong></button>)}</div></>}</div></div>
}

function formatCell(value: unknown) {
  if (typeof value === 'boolean') return value ? 'Activo' : 'Inactivo'
  return String(value ?? '—')
}

function Icon({ name }: { name: 'edit' | 'trash' }) {
  return name === 'edit' ? (
    <svg aria-hidden="true" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 20h9" /><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" /></svg>
  ) : (
    <svg aria-hidden="true" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 6h18" /><path d="M8 6V4h8v2" /><path d="m19 6-1 14H6L5 6" /><path d="M10 11v5M14 11v5" /></svg>
  )
}

function App() {
  const [forms, setForms] = useState<Record<string, FormState>>({
    tables: { ...tableInitialState },
    categories: { ...categoryInitialState },
    products: { ...productInitialState },
    profiles: { ...profileInitialState },
    orders: { ...orderInitialState },
    sales: { ...saleInitialState },
    inventory: { ...inventoryInitialState },
  })

  const [alerts, setAlerts] = useState<Record<string, Alert>>({})
  const [loading, setLoading] = useState<Record<string, boolean>>({})
  const [sessionUser, setSessionUser] = useState<SessionUser | null>(null)
  const [authMode, setAuthMode] = useState<AuthMode>('login')
  const [activeMenu, setActiveMenu] = useState<(typeof menuItems)[number]['id']>('dashboard')
  const [records, setRecords] = useState<Record<string, Record<string, unknown>[]>>({})
  const [recordsLoading, setRecordsLoading] = useState<Record<string, boolean>>({})
  const [recordsError, setRecordsError] = useState<Record<string, string>>({})
  const [editing, setEditing] = useState<keyof typeof baseFormMap | null>(null)
  const [deletingId, setDeletingId] = useState<string>()
  const [pendingDelete, setPendingDelete] = useState<{ formName: keyof typeof baseFormMap; id: string } | null>(null)
  const [saleAmounts, setSaleAmounts] = useState({ subtotal: 0, totalCost: 0, total: 0 })
  const [orderCart, setOrderCart] = useState<{ product_id: string; quantity: number }[]>([])
  const [refreshToken, setRefreshToken] = useState(0)
  const alertTimers = useRef<Record<string, ReturnType<typeof setTimeout>>>({})

  const loadRecords = async (formName: keyof typeof baseFormMap) => {
    setRecordsLoading((prev) => ({ ...prev, [formName]: true }))
    setRecordsError((prev) => ({ ...prev, [formName]: '' }))
    try {
      const result = await formServices[formName].list()
      if (result.error) throw result.error
      setRecords((prev) => ({ ...prev, [formName]: (result.data ?? []) as Record<string, unknown>[] }))
    } catch (error) {
      setRecordsError((prev) => ({ ...prev, [formName]: error instanceof Error ? error.message : 'No se pudieron cargar los registros.' }))
    } finally {
      setRecordsLoading((prev) => ({ ...prev, [formName]: false }))
    }
  }

  useEffect(() => {
    sectionOrderMap[activeMenu].forEach((formName) => { void loadRecords(formName) })
  }, [activeMenu, sessionUser])

  useEffect(() => {
    if (!sessionUser) return
    void supabase.from('roles').select('id, name, code').then(({ data }) => {
      setRecords((prev) => ({ ...prev, roles: (data ?? []) as Record<string, unknown>[] }))
    })
    ;(['tables', 'categories', 'products', 'profiles', 'orders'] as const).forEach((formName) => { void loadRecords(formName) })
  }, [sessionUser])

  useEffect(() => {
    const orderId = String(forms.sales.order_id ?? '')
    if (!orderId) { setSaleAmounts({ subtotal: 0, totalCost: 0, total: 0 }); return }
    void getOrderAmounts(orderId).then(({ data }) => {
      const subtotal = (data ?? []).reduce((sum, item) => sum + Number(item.quantity) * Number(item.unit_price), 0)
      const totalCost = (data ?? []).reduce((sum, item) => sum + Number(item.quantity) * Number(item.unit_cost), 0)
      const discount = Number(forms.sales.discount ?? 0)
      setSaleAmounts({ subtotal, totalCost, total: Math.max(subtotal - (Number.isFinite(discount) ? discount : 0), 0) })
    })
  }, [forms.sales.order_id, forms.sales.discount])

  useEffect(() => {
    if (!sessionUser) return
    const channel = supabase
      .channel('restaurant-live-updates')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'tables' }, () => {
        setRefreshToken((value) => value + 1)
        void loadRecords('tables')
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'orders' }, () => {
        setRefreshToken((value) => value + 1)
        void loadRecords('orders')
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'sales' }, () => {
        setRefreshToken((value) => value + 1)
        void loadRecords('sales')
      })
      .subscribe()

    return () => { void supabase.removeChannel(channel) }
  }, [sessionUser])

  useEffect(() => {
    const syncSession = async () => {
      setSessionUser(await getSessionUser())
    }

    syncSession()

    const { data: authSubscription } = supabase.auth.onAuthStateChange(async (_event, session) => {
      if (!session) {
        setSessionUser(null)
        return
      }

      setSessionUser(await getSessionUser())
    })

    return () => {
      authSubscription.subscription.unsubscribe()
    }
  }, [])

  const setFormAlert = (formName: string, alert: Alert) => {
    const existingTimer = alertTimers.current[formName]
    if (existingTimer) clearTimeout(existingTimer)
    setAlerts((prev) => ({ ...prev, [formName]: alert }))
    alertTimers.current[formName] = setTimeout(() => {
      setAlerts((prev) => {
        const next = { ...prev }
        delete next[formName]
        return next
      })
      delete alertTimers.current[formName]
    }, 6000)
  }

  const updateField = (formName: keyof typeof baseFormMap, field: string, value: string | boolean | number) => {
    setForms((prev) => ({
      ...prev,
      [formName]: {
        ...prev[formName],
        [field]: value,
      },
    }))
  }

  const clearForm = (formName: keyof typeof baseFormMap) => {
    setForms((prev) => ({
      ...prev,
      [formName]: { ...baseFormMap[formName] },
    }))
  }

  const normalizeValue = (value: string | boolean | number | null | undefined) => {
    if (value === null || value === undefined) return null
    if (typeof value === 'boolean' || typeof value === 'number') return value
    const trimmed = value.trim()
    if (trimmed === '') return null
    if (trimmed === 'true' || trimmed === 'false') return trimmed === 'true'
    return trimmed
  }

  const buildPayload = (formName: keyof typeof baseFormMap, currentForm: FormState) => {
    const payload: Record<string, unknown> = {}

    Object.entries(currentForm).forEach(([key, value]) => {
      const normalized = normalizeValue(value)
      if (normalized === null) return

      if (
        ['table_number', 'quantity', 'price', 'cost_price', 'stock', 'min_stock', 'subtotal', 'discount', 'total', 'total_cost', 'profit'].includes(key)
      ) {
        payload[key] = Number(normalized)
        return
      }

      payload[key] = normalized
    })

    if (formName === 'products') {
      payload.manage_stock = payload.product_type === 'INVENTARIABLE'
      if (payload.product_type === 'PLATO') {
        payload.stock = 0
        payload.min_stock = 0
      }
    }

    return payload
  }

  const handleSubmit = async (formName: keyof typeof baseFormMap) => {
    const currentForm = forms[formName]
    const validation = validateRequiredFields(currentForm, requiredMap[formName] ?? [], fieldLabels) || validateNumericFields(currentForm, numericFields, fieldLabels)

    if (validation) {
      setFormAlert(formName, { type: 'error', text: validation })
      return
    }

    setLoading((prev) => ({ ...prev, [formName]: true }))

    try {
      const payload = buildPayload(formName, currentForm)
      const service = formServices[formName]
      if (formName === 'orders' && editing !== formName && orderCart.length === 0) {
        setFormAlert(formName, { type: 'error', text: 'Agrega al menos un producto al pedido.' })
        return
      }
      const result = formName === 'orders' && editing !== formName
        ? await createManualOrder(String(currentForm.table_id), orderCart, String(currentForm.notes ?? ''))
        : formName === 'orders' && editing === formName
          ? await updateManualOrder(String(currentForm.id), String(currentForm.table_id), orderCart, String(currentForm.notes ?? ''))
        : formName === 'sales' && editing !== formName
          ? await completeOrderSale(String(currentForm.order_id), Number(currentForm.discount ?? 0), String(currentForm.payment_method), Number(currentForm.payment_amount), String(currentForm.payment_reference ?? ''))
        : editing === formName
          ? await service.update(String(forms[formName].id), payload)
          : await service.create(payload)
      const { error } = result

      if (error) throw error

      setFormAlert(formName, { type: 'success', text: editing === formName ? 'Registro actualizado correctamente.' : 'Datos guardados correctamente.' })
      clearForm(formName)
      if (formName === 'orders') setOrderCart([])
      setEditing(null)
      await loadRecords(formName)
    } catch (error) {
      const message = error instanceof Error ? error.message : 'No se pudo guardar.'
      setFormAlert(formName, { type: 'error', text: message })
    } finally {
      setLoading((prev) => ({ ...prev, [formName]: false }))
    }
  }

  const addOrderItem = () => {
    const productId = String(forms.orders.product_id ?? '')
    const quantity = Number(forms.orders.quantity)
    if (!productId) return setFormAlert('orders', { type: 'error', text: 'Selecciona un producto.' })
    if (!Number.isFinite(quantity) || quantity <= 0) return setFormAlert('orders', { type: 'error', text: 'La cantidad debe ser mayor que cero.' })
    setOrderCart((items) => {
      const existing = items.find((item) => item.product_id === productId)
      if (existing) return items.map((item) => item.product_id === productId ? { ...item, quantity: item.quantity + quantity } : item)
      return [...items, { product_id: productId, quantity }]
    })
    updateField('orders', 'product_id', '')
    updateField('orders', 'quantity', '')
  }

  const removeOrderItem = (productId: string) => setOrderCart((items) => items.filter((item) => item.product_id !== productId))

  const handleEdit = async (formName: keyof typeof baseFormMap, row: Record<string, unknown>) => {
    setForms((prev) => ({ ...prev, [formName]: { ...baseFormMap[formName], ...row } as FormState }))
    if (formName === 'orders' && row.id) {
      const { data, error } = await getOrderItems(String(row.id))
      if (error) {
        setFormAlert(formName, { type: 'error', text: 'No se pudo cargar el detalle del pedido.' })
        return
      }
      setOrderCart((data ?? []).map((item) => ({ product_id: String(item.product_id), quantity: Number(item.quantity) })))
    }
    setEditing(formName)
    setFormAlert(formName, { type: 'success', text: 'Editando registro. Guarda para confirmar los cambios.' })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleDelete = async (formName: keyof typeof baseFormMap, id: string) => {
    if (!id) return
    setDeletingId(id)
    try {
      const { data, error } = await formServices[formName].remove(id)
      if (error) throw error
      if (!data || data.length === 0) throw new Error('No se pudo eliminar el registro. Puede que no tengas permisos o que ya no exista.')
      setFormAlert(formName, { type: 'success', text: 'Registro eliminado correctamente.' })
      await loadRecords(formName)
    } catch (error) {
      setFormAlert(formName, { type: 'error', text: error instanceof Error ? error.message : 'No se pudo eliminar el registro.' })
    } finally {
      setDeletingId(undefined)
    }
  }

  const requestDelete = (formName: keyof typeof baseFormMap, id: string) => {
    if (id) setPendingDelete({ formName, id })
  }

  const handleSignOut = async () => {
    await signOutUser()
    setSessionUser(null)
  }

  const renderFormCard = (key: keyof typeof baseFormMap) => {
    const cardMap: Record<keyof typeof baseFormMap, React.ReactNode> = {
      tables: (
        <section key="tables" className="form-card">
          <div className="card-header">
            <h2>Mesas</h2>
          </div>
          <div className="form-grid">
            <FormField field="table_number" label="Número de mesa" value={forms.tables.table_number} onChange={(field, value) => updateField('tables', field, value)} type="number" required />
            <FormField field="name" label="Nombre" value={forms.tables.name} onChange={(field, value) => updateField('tables', field, value)} required />
            <FormField field="status" label="Estado" value={forms.tables.status} onChange={(field, value) => updateField('tables', field, value)} type="select" required options={['LIBRE', 'OCUPADA']} />
          </div>
          <button type="button" onClick={() => handleSubmit('tables')} disabled={loading.tables}>
            {loading.tables ? 'Guardando...' : 'Guardar mesa'}
          </button>
          {alerts.tables && <p className={`alert ${alerts.tables.type}`}>{alerts.tables.text}</p>}
        </section>
      ),
      categories: (
        <section key="categories" className="form-card">
          <div className="card-header">
            <h2>Categorías</h2>
          </div>
          <div className="form-grid single-column">
            <FormField field="name" label="Nombre" value={forms.categories.name} onChange={(field, value) => updateField('categories', field, value)} required />
          </div>
          <button type="button" onClick={() => handleSubmit('categories')} disabled={loading.categories}>
            {loading.categories ? 'Guardando...' : 'Guardar categoría'}
          </button>
          {alerts.categories && <p className={`alert ${alerts.categories.type}`}>{alerts.categories.text}</p>}
        </section>
      ),
      products: (
        <section key="products" className="form-card">
          <div className="card-header">
            <h2>Productos</h2>
          </div>
          <div className="form-grid">
            <ReferenceField id="product-category" label="Categoría" value={String(forms.products.category_id ?? '')} rows={records.categories ?? []} onChange={(value) => updateField('products', 'category_id', value)} required />
            <FormField field="name" label="Nombre" value={forms.products.name} onChange={(field, value) => updateField('products', field, value)} required />
            <FormField field="description" label="Descripción" value={forms.products.description} onChange={(field, value) => updateField('products', field, value)} />
            <p className="field-help product-sku-note">El SKU se generará automáticamente al guardar el producto.</p>
            <FormField field="product_type" label="Tipo" value={forms.products.product_type} onChange={(field, value) => updateField('products', field, value)} type="select" required options={['INVENTARIABLE', 'PLATO']} />
            <FormField field="price" label="Precio" value={forms.products.price} onChange={(field, value) => updateField('products', field, value)} type="number" required />
            <FormField field="cost_price" label="Costo" value={forms.products.cost_price} onChange={(field, value) => updateField('products', field, value)} type="number" required />
            {forms.products.product_type === 'INVENTARIABLE' && <>
              <FormField field="stock" label="Stock actual" value={forms.products.stock} onChange={(field, value) => updateField('products', field, value)} type="number" />
              <FormField field="min_stock" label="Stock mínimo" value={forms.products.min_stock} onChange={(field, value) => updateField('products', field, value)} type="number" />
              <p className="field-help product-stock-note">Este producto controla existencias y tendrá alertas de stock bajo.</p>
            </>}
            {forms.products.product_type === 'PLATO' && <p className="field-help product-stock-note">Los platos se preparan por pedido y no manejan stock.</p>}
          </div>
          <button type="button" onClick={() => handleSubmit('products')} disabled={loading.products}>
            {loading.products ? 'Guardando...' : 'Guardar producto'}
          </button>
          {alerts.products && <p className={`alert ${alerts.products.type}`}>{alerts.products.text}</p>}
        </section>
      ),
      profiles: (
        <section key="profiles" className="form-card">
          <div className="card-header">
            <h2>Perfiles</h2>
          </div>
          <div className="form-grid">
            <FormField field="full_name" label="Nombre completo" value={forms.profiles.full_name} onChange={(field, value) => updateField('profiles', field, value)} required />
            <ReferenceField id="profile-role" label="Rol" value={String(forms.profiles.role_id ?? '')} rows={records.roles ?? []} onChange={(value) => updateField('profiles', 'role_id', value)} required />
          </div>
          <button type="button" onClick={() => handleSubmit('profiles')} disabled={loading.profiles}>
            {loading.profiles ? 'Guardando...' : 'Guardar perfil'}
          </button>
          {alerts.profiles && <p className={`alert ${alerts.profiles.type}`}>{alerts.profiles.text}</p>}
        </section>
      ),
      orders: (
        <section key="orders" className="form-card">
          <div className="card-header">
            <h2>Pedidos</h2>
          </div>
          <div className="form-grid">
            <ReferenceField id="order-table" label="Mesa" value={String(forms.orders.table_id ?? '')} rows={records.tables ?? []} onChange={(value) => updateField('orders', 'table_id', value)} required />
            <ReferenceField key={`order-product-${orderCart.length}`} id="order-product" label="Producto" value={String(forms.orders.product_id ?? '')} rows={records.products ?? []} onChange={(value) => updateField('orders', 'product_id', value)} />
            <FormField field="quantity" label="Cantidad" value={forms.orders.quantity} onChange={(field, value) => updateField('orders', field, value)} type="number" />
            <button type="button" className="add-item-button" onClick={addOrderItem}>Agregar producto</button>
            {orderCart.length > 0 && <div className="order-cart"><strong>Detalle del pedido</strong>{orderCart.map((item) => { const product = (records.products ?? []).find((row) => String(row.id) === item.product_id); return <div className="order-cart-row" key={item.product_id}><span>{String(product?.name ?? 'Producto')} × {item.quantity}</span><button type="button" onClick={() => removeOrderItem(item.product_id)} aria-label="Quitar producto">Quitar</button></div> })}</div>}
            <FormField field="notes" label="Observaciones" value={forms.orders.notes} onChange={(field, value) => updateField('orders', field, value)} />
            <p className="field-help">El pedido queda pendiente para cocina y se registra con el usuario actual.</p>
          </div>
          <button type="button" onClick={() => handleSubmit('orders')} disabled={loading.orders}>
            {loading.orders ? 'Guardando...' : 'Guardar pedido'}
          </button>
          {alerts.orders && <p className={`alert ${alerts.orders.type}`}>{alerts.orders.text}</p>}
        </section>
      ),
      sales: (
        <section key="sales" className="form-card">
          <div className="card-header">
            <h2>Ventas</h2>
          </div>
          <div className="form-grid">
            <ReferenceField id="sale-order" label="Pedido" value={String(forms.sales.order_id ?? '')} rows={(records.orders ?? []).filter((row) => ['PENDIENTE', 'EN_PREPARACION', 'LISTO'].includes(String(row.status)))} onChange={(value) => updateField('sales', 'order_id', value)} required />
            <div className="calculated-field"><span>Subtotal</span><strong>S/ {saleAmounts.subtotal.toFixed(2)}</strong></div>
            <FormField field="discount" label="Descuento" value={forms.sales.discount} onChange={(field, value) => updateField('sales', field, value)} type="number" />
            <div className="calculated-field total"><span>Total a cobrar</span><strong>S/ {saleAmounts.total.toFixed(2)}</strong></div>
            <FormField field="payment_method" label="Método de pago" value={forms.sales.payment_method} onChange={(field, value) => updateField('sales', field, value)} type="select" required options={['EFECTIVO', 'YAPE', 'PLIN', 'TARJETA', 'TRANSFERENCIA']} />
            <FormField field="payment_amount" label="Monto recibido" value={forms.sales.payment_amount} onChange={(field, value) => updateField('sales', field, value)} type="number" required />
            <FormField field="payment_reference" label="Referencia de pago" value={forms.sales.payment_reference} onChange={(field, value) => updateField('sales', field, value)} />
          </div>
          <button type="button" onClick={() => handleSubmit('sales')} disabled={loading.sales}>
            {loading.sales ? 'Guardando...' : 'Guardar venta'}
          </button>
          {alerts.sales && <p className={`alert ${alerts.sales.type}`}>{alerts.sales.text}</p>}
        </section>
      ),
      inventory: (
        <section key="inventory" className="form-card">
          <div className="card-header">
            <h2>Inventario</h2>
          </div>
          <div className="form-grid">
            <ReferenceField id="inventory-product" label="Producto" value={String(forms.inventory.product_id ?? '')} rows={records.products ?? []} onChange={(value) => updateField('inventory', 'product_id', value)} required />
            <FormField field="movement_type" label="Tipo de movimiento" value={forms.inventory.movement_type} onChange={(field, value) => updateField('inventory', field, value)} type="select" required options={['INITIAL', 'PURCHASE', 'SALE', 'ADJUSTMENT_IN', 'ADJUSTMENT_OUT', 'RETURN']} optionLabels={movementLabels} />
            <FormField field="quantity" label="Cantidad" value={forms.inventory.quantity} onChange={(field, value) => updateField('inventory', field, value)} type="number" required />
            <FormField field="stock_before" label="Stock antes" value={forms.inventory.stock_before} onChange={(field, value) => updateField('inventory', field, value)} type="number" required />
            <FormField field="stock_after" label="Stock después" value={forms.inventory.stock_after} onChange={(field, value) => updateField('inventory', field, value)} type="number" required />
            <FormField field="reference_type" label="Referencia" value={forms.inventory.reference_type} onChange={(field, value) => updateField('inventory', field, value)} />
            <FormField field="reference_id" label="ID de referencia" value={forms.inventory.reference_id} onChange={(field, value) => updateField('inventory', field, value)} />
            <FormField field="notes" label="Notas" value={forms.inventory.notes} onChange={(field, value) => updateField('inventory', field, value)} />
            <FormField field="created_by" label="Registrado por" value={forms.inventory.created_by} onChange={(field, value) => updateField('inventory', field, value)} />
          </div>
          <button type="button" onClick={() => handleSubmit('inventory')} disabled={loading.inventory}>
            {loading.inventory ? 'Guardando...' : 'Guardar movimiento'}
          </button>
          {alerts.inventory && <p className={`alert ${alerts.inventory.type}`}>{alerts.inventory.text}</p>}
        </section>
      ),
    }

    return cardMap[key]
  }

  return (
    <div className="app-shell">
      {!sessionUser && (
        <>
          <AuthForm
            authMode={authMode}
            setAuthMode={setAuthMode}
            onLoggedIn={setSessionUser}
            onAuthStateChange={(alert) => setFormAlert('auth', alert)}
          />
          {alerts.auth && <p className={`alert ${alerts.auth.type}`}>{alerts.auth.text}</p>}
        </>
      )}

      {sessionUser && (
        <main className="panel-shell">
          

          <nav className="main-menu" aria-label="Menú principal">
            {menuItems.map((item) => (
              <button
                key={item.id}
                type="button"
                className={activeMenu === item.id ? 'menu-button active' : 'menu-button'}
                onClick={() => setActiveMenu(item.id)}
              >
                {item.label}
              </button>
            ))}
          </nav>

          <Dashboard sessionUser={sessionUser} onSignOut={handleSignOut} showMetrics={activeMenu === 'dashboard'} refreshToken={refreshToken} />

          {activeMenu === 'cocina' && <Kitchen refreshToken={refreshToken} />}

          {activeMenu !== 'dashboard' && activeMenu !== 'cocina' && (
            <div className="section-groups">
              {sectionOrderMap[activeMenu].map((key) => (
                <div key={key} className="section-panel">
                  {renderFormCard(key)}
                  <RecordsList formName={key} rows={records[key] ?? []} loading={recordsLoading[key] ?? false} error={recordsError[key]} onEdit={(row) => void handleEdit(key, row)} onDelete={(id) => requestDelete(key, id)} deletingId={deletingId} records={records} />
                </div>
              ))}
            </div>
          )}
        </main>
      )}
      {pendingDelete && <div className="confirm-overlay" role="presentation"><section className="confirm-dialog" role="dialog" aria-modal="true" aria-labelledby="confirm-title"><h2 id="confirm-title">¿Eliminar registro?</h2><p>Esta acción no se puede deshacer.</p><div className="confirm-actions"><button type="button" className="secondary-button" onClick={() => setPendingDelete(null)}>Cancelar</button><button type="button" className="danger-button" onClick={() => { const request = pendingDelete; setPendingDelete(null); void handleDelete(request.formName, request.id) }}>Eliminar</button></div></section></div>}
    </div>
  )
}

export default App

import { createCrudService } from '../shared/crud'

export type InventoryMovementRecord = {
  id?: string
  product_id: string
  movement_type: 'INITIAL' | 'PURCHASE' | 'SALE' | 'ADJUSTMENT_IN' | 'ADJUSTMENT_OUT' | 'RETURN'
  quantity: number | string
  stock_before: number | string
  stock_after: number | string
  reference_type?: string
  reference_id?: string
  notes?: string
  created_by?: string
}

export const inventoryService = createCrudService<InventoryMovementRecord>('inventory_movements')

export const inventoryInitialState = {
  product_id: '',
  movement_type: 'PURCHASE',
  quantity: '',
  stock_before: '',
  stock_after: '',
  reference_type: 'MANUAL',
  reference_id: '',
  notes: '',
  created_by: '',
}

export const inventoryRequiredFields = ['product_id', 'movement_type', 'quantity', 'stock_before', 'stock_after']

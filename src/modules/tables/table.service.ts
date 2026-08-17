import { createCrudService } from '../shared/crud'

export type TableRecord = {
  id?: string
  table_number: number | string
  name?: string
  status: 'LIBRE' | 'OCUPADA'
  active: boolean
}

export const tableService = createCrudService<TableRecord>('tables')

export const tableInitialState = {
  table_number: '',
  name: '',
  status: 'LIBRE',
}

export const tableRequiredFields = ['table_number']

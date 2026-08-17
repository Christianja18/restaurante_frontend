import { createCrudService } from '../shared/crud'

export type CategoryRecord = {
  id?: string
  name: string
  active: boolean
}

export const categoryService = createCrudService<CategoryRecord>('categories')

export const categoryInitialState = {
  name: '',
}

export const categoryRequiredFields = ['name']

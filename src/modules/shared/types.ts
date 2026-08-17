export type FormValue = string | number | boolean

export type FormState = Record<string, FormValue>

export type AlertType = 'success' | 'error'

export type Alert = {
  type: AlertType
  text: string
}

export type SessionUser = {
  id: string
  email: string | null
  full_name?: string | null
  role_code?: string | null
}

export type CrudService<T> = {
  list: () => Promise<{ data: T[] | null; error: Error | null }>
  getById: (id: string) => Promise<{ data: T | null; error: Error | null }>
  create: (payload: Partial<T>) => Promise<{ data: T[] | null; error: Error | null }>
  update: (id: string, payload: Partial<T>) => Promise<{ data: T[] | null; error: Error | null }>
  remove: (id: string) => Promise<{ data: T[] | null; error: Error | null }>
}

import { supabase } from '../../lib/supabase'

export const createCrudService = <T = Record<string, unknown>>(tableName: string) => ({
  list: async () => {
    const { data, error } = await supabase.from(tableName).select('*')
    return { data: (data ?? []) as T[], error }
  },

  getById: async (id: string) => {
    const { data, error } = await supabase.from(tableName).select('*').eq('id', id).single()
    return { data: data as T | null, error }
  },

  create: async (payload: Partial<T>) => {
    const { data, error } = await supabase.from(tableName).insert([payload as never]).select()
    return { data: (data ?? []) as T[], error }
  },

  update: async (id: string, payload: Partial<T>) => {
    const { data, error } = await supabase.from(tableName).update(payload as never).eq('id', id).select()
    return { data: (data ?? []) as T[], error }
  },

  remove: async (id: string) => {
    const { data, error } = await supabase.from(tableName).delete().eq('id', id).select()
    return { data: (data ?? []) as T[], error }
  },
})

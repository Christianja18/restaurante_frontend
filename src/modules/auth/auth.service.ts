import { supabase } from '../../lib/supabase'
import type { SessionUser } from '../shared/types'

export type AuthFormState = {
  email: string
  password: string
  full_name: string
  role_code: string
}

export const authInitialState: AuthFormState = {
  email: '',
  password: '',
  full_name: '',
  role_code: 'VENDEDOR',
}

export const getSessionUser = async (): Promise<SessionUser | null> => {
  const { data: sessionData } = await supabase.auth.getSession()
  const session = sessionData.session

  if (!session) {
    return null
  }

  const { data: profile } = await supabase.from('profiles').select('full_name, role_id').eq('id', session.user.id).single()

  if (!profile) {
    return {
      id: session.user.id,
      email: session.user.email ?? null,
      full_name: session.user.email ?? null,
      role_code: 'VENDEDOR',
    }
  }

  const { data: role } = await supabase.from('roles').select('code').eq('id', profile.role_id).single()

  return {
    id: session.user.id,
    email: session.user.email ?? null,
    full_name: profile.full_name,
    role_code: role?.code ?? 'VENDEDOR',
  }
}

export const signUpUser = async (form: AuthFormState) => {
  return supabase.auth.signUp({
    email: form.email.trim(),
    password: form.password.trim(),
    options: {
      data: {
        full_name: form.full_name,
        role_code: form.role_code,
      },
    },
  })
}

export const signInUser = async (form: AuthFormState) =>
  supabase.auth.signInWithPassword({
    email: form.email.trim(),
    password: form.password.trim(),
  })

export const signOutUser = async () => supabase.auth.signOut()

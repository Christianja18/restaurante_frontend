import { createCrudService } from '../shared/crud'

export type ProfileRecord = {
  id?: string
  full_name: string
  role_id: string
  active: boolean
}

export const profileService = createCrudService<ProfileRecord>('profiles')

export const profileInitialState = {
  full_name: '',
  role_id: '',
}

export const profileRequiredFields = ['full_name', 'role_id']

import type { FormState } from './types'

export const validateRequiredFields = (
  currentForm: FormState,
  requiredFields: string[],
  labels: Record<string, string> = {},
): string => {
  const missing = requiredFields.filter((field) => {
    const value = currentForm[field]
    return value === undefined || value === null || String(value).trim() === ''
  })

  if (missing.length > 0) {
    return `Completa los campos obligatorios: ${missing.map((field) => labels[field] ?? field).join(', ')}.`
  }

  return ''
}

export const validateNumericFields = (currentForm: FormState, fields: string[], labels: Record<string, string> = {}) => {
  for (const field of fields) {
    const value = currentForm[field]
    if (value === undefined || value === null || String(value).trim() === '') continue
    const number = Number(value)
    const label = labels[field] ?? field
    if (!Number.isFinite(number)) return `${label}: ingresa un número válido.`
    if (number < 0) return `${label}: no puede ser negativo.`
  }
  return ''
}

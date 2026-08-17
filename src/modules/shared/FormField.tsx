import type { FormState, FormValue } from './types'

type FormFieldProps = {
  field: string
  label: string
  value: FormValue | undefined
  onChange: (field: string, value: FormValue) => void
  type?: 'text' | 'number' | 'select' | 'checkbox'
  required?: boolean
  options?: string[]
  optionLabels?: Record<string, string>
  formName?: string
  formState?: FormState
}

export function FormField({
  field,
  label,
  value,
  onChange,
  type = 'text',
  required = false,
  options = [],
  optionLabels = {},
}: FormFieldProps) {
  if (type === 'checkbox') {
    return (
      <label className="checkbox-field" key={field}>
        <input
          type="checkbox"
          checked={Boolean(value)}
          onChange={(event) => onChange(field, event.target.checked)}
        />
        <span>{label}</span>
      </label>
    )
  }

  const isNumber = type === 'number'

  if (type === 'select') {
    return (
      <div className="field" key={field}>
        <label htmlFor={field}>
          {label}
          {required && <span className="required"> *</span>}
        </label>
        <div className="select-control">
        <select id={field} value={String(value ?? '')} onChange={(event) => onChange(field, event.target.value)}>
          {options.map((option) => (
            <option key={option} value={option}>
              {optionLabels[option] ?? option}
            </option>
          ))}
        </select>
        <span className="control-chevron" aria-hidden="true" />
        </div>
      </div>
    )
  }

  return (
    <div className="field" key={field}>
      <label>
        {label}
        {required && <span className="required"> *</span>}
      </label>
      <input
        type={type}
        min={isNumber ? 0 : undefined}
        step={isNumber ? 'any' : undefined}
        inputMode={isNumber ? 'decimal' : undefined}
        value={String(value ?? '')}
        onKeyDown={(event) => { if (isNumber && ['-', '+', 'e', 'E'].includes(event.key)) event.preventDefault() }}
        onChange={(event) => onChange(field, event.target.value.replace(isNumber ? /[^0-9.]/g : '', ''))}
      />
    </div>
  )
}

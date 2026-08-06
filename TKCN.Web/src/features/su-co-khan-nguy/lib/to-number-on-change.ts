import type { ChangeEvent } from 'react'

// Input HTML type='number' luôn cho giá trị string trong onChange mặc định của RHF —
// tự convert sang number (thay vì z.coerce trong schema, vốn làm input/output type
// của schema lệch nhau và gây xung đột generic UseFormReturn khó đọc).
export function toNumberOnChange(field: {
  onChange: (value: number | undefined) => void
}) {
  return (e: ChangeEvent<HTMLInputElement>) => {
    field.onChange(e.target.value === '' ? undefined : e.target.valueAsNumber)
  }
}

import type { PaymentMethod } from '../types'

const METHODS: PaymentMethod[] = ['Cash', 'KHQR', 'Bank transfer', 'Card']

interface PaymentMethodFieldProps {
  value: PaymentMethod
  onChange: (method: PaymentMethod) => void
}

export function PaymentMethodField({ value, onChange }: PaymentMethodFieldProps) {
  return (
    <label className="form-field">
      <span>Paid by</span>
      <select value={value} onChange={(e) => onChange(e.target.value as PaymentMethod)}>
        {METHODS.map((m) => (
          <option key={m} value={m}>
            {m}
          </option>
        ))}
      </select>
    </label>
  )
}

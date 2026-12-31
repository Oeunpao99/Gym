import { useEffect, useState } from 'react'
import { listEntities } from '../api/entities'
import type { EntitySchema, FieldType } from '../config/entitySchemas'
import { PhotoField } from './PhotoField'

const isNumeric = (type: FieldType) => type === 'number' || type === 'money'

interface EntityModalProps {
  schema: EntitySchema
  initial: Record<string, unknown>
  onSave: (values: Record<string, unknown>) => Promise<void>
  onClose: () => void
}

export function EntityModal({ schema, initial, onSave, onClose }: EntityModalProps) {
  const [values, setValues] = useState<Record<string, unknown>>(initial)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [loadedOptions, setLoadedOptions] = useState<Record<string, string[]>>({})

  useEffect(() => {
    for (const { key, optionsFrom } of schema.formFields) {
      if (!optionsFrom) continue
      listEntities<Record<string, unknown>>(optionsFrom.apiPath)
        .then((rows) => {
          const options = rows.map((row) => String(row[optionsFrom.valueKey]))
          setLoadedOptions((prev) => ({ ...prev, [key]: options }))
          if (options.length === 1) setValues((prev) => ({ ...prev, [key]: prev[key] || options[0] }))
        })
        .catch(() => setError('Failed to load form options'))
    }
  }, [schema])

  function setField(key: string, value: unknown) {
    setValues((prev) => ({ ...prev, [key]: value }))
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    setError(null)
    try {
      await onSave(values)
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <h3>
          {initial.id ? 'Edit' : 'Add'} {schema.singular}
        </h3>
        <form onSubmit={handleSubmit}>
          {schema.formFields.map((field) =>
            field.type === 'image' ? (
              <PhotoField
                key={field.key}
                value={(values[field.key] as string) ?? ''}
                onChange={(photoUrl) => setField(field.key, photoUrl)}
              />
            ) : (
              <label key={field.key} className="form-field">
                <span>{field.label}</span>
                {field.type === 'select' ? (
                  <select
                    value={(values[field.key] as string) ?? ''}
                    disabled={field.readOnly}
                    required={field.required}
                    onChange={(e) => setField(field.key, e.target.value)}
                  >
                    <option value="" disabled>
                      Select...
                    </option>
                    {(field.options ?? loadedOptions[field.key])?.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                ) : field.type === 'checkbox' ? (
                  <input
                    type="checkbox"
                    checked={Boolean(values[field.key])}
                    disabled={field.readOnly}
                    onChange={(e) => setField(field.key, e.target.checked)}
                  />
                ) : field.type === 'textarea' ? (
                  <textarea
                    value={(values[field.key] as string) ?? ''}
                    disabled={field.readOnly}
                    onChange={(e) => setField(field.key, e.target.value)}
                  />
                ) : (
                  <input
                    type={isNumeric(field.type) ? 'number' : field.type === 'date' ? 'date' : 'text'}
                    min={isNumeric(field.type) ? 0 : undefined}
                    step={field.type === 'money' ? 'any' : undefined}
                    value={(values[field.key] as string | number) ?? ''}
                    disabled={field.readOnly}
                    required={field.required}
                    onChange={(e) => {
                      const { value } = e.target
                      if (isNumeric(field.type))
                        setField(field.key, value === '' && field.nullable ? null : Number(value))
                      // A cleared date must be sent as null; the API rejects an empty string.
                      else setField(field.key, field.type === 'date' ? value || null : value)
                    }}
                  />
                )}
              </label>
            ),
          )}
          {error && <p className="error-text">{error}</p>}
          <div className="modal-actions">
            <button type="button" onClick={onClose} disabled={saving}>
              Cancel
            </button>
            <button type="submit" className="primary" disabled={saving}>
              {saving ? 'Saving...' : 'Save'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

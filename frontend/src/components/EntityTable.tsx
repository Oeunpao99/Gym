import type { EntitySchema, FieldSchema } from '../config/entitySchemas'
import { FitTable } from './FitTable'
import { formatPrice } from '../utils/money'
import { Avatar } from './Avatar'
import { StatusBadge } from './StatusBadge'

function renderCell(col: FieldSchema, row: Record<string, unknown>) {
  const value = row[col.key]
  if (col.type === 'checkbox') return value ? 'Yes' : 'No'
  if (value === null || value === undefined || value === '') return '—'
  if (col.key === 'status') return <StatusBadge status={String(value)} />
  if (col.type === 'money') return formatPrice(Number(value))
  if (col.photoKey) {
    return (
      <span className="person">
        <Avatar name={String(value)} photoUrl={row[col.photoKey] as string | null} />
        {String(value)}
      </span>
    )
  }
  return String(value)
}

interface EntityTableProps {
  schema: EntitySchema
  rows: Record<string, unknown>[]
  onEdit: (row: Record<string, unknown>) => void
  onDelete: (row: Record<string, unknown>) => void
  extraActions?: (row: Record<string, unknown>) => React.ReactNode
}

export function EntityTable({ schema, rows, onEdit, onDelete, extraActions }: EntityTableProps) {
  return (
    <FitTable>
        <thead>
          <tr>
            {schema.columns.map((col) => (
              <th key={col.key} className={col.optional ? 'optional' : undefined}>{col.label}</th>
            ))}
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={String(row.id)}>
              {schema.columns.map((col) => (
                <td key={col.key} className={col.optional ? 'optional' : undefined}>{renderCell(col, row)}</td>
              ))}
              <td className="actions-cell">
                {extraActions?.(row)}
                <button onClick={() => onEdit(row)}>Edit</button>
                <button onClick={() => onDelete(row)} className="danger">
                  Delete
                </button>
              </td>
            </tr>
          ))}
          {rows.length === 0 && (
            <tr>
              <td colSpan={schema.columns.length + 1} className="empty-row">
                No records yet.
              </td>
            </tr>
          )}
        </tbody>
      </FitTable>
  )
}

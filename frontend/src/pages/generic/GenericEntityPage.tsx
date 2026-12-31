import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { entitySchemas } from '../../config/entitySchemas'
import { createEntity, deleteEntity, listEntities, updateEntity } from '../../api/entities'
import { EntityTable } from '../../components/EntityTable'
import { ConfirmDialog } from '../../components/ConfirmDialog'
import { EntityModal } from '../../components/EntityModal'
import { SkeletonTable } from '../../components/Skeleton'

export function GenericEntityPage({ entityKey: entityKeyProp }: { entityKey?: string } = {}) {
  const { entityKey: entityKeyParam } = useParams<{ entityKey: string }>()
  const entityKey = entityKeyProp ?? entityKeyParam
  const schema = entityKey ? entitySchemas[entityKey] : undefined

  const navigate = useNavigate()
  const [rows, setRows] = useState<Record<string, unknown>[]>([])
  const [loading, setLoading] = useState(true)
  const [editing, setEditing] = useState<Record<string, unknown> | null>(null)
  const [showModal, setShowModal] = useState(false)
  const [deleting, setDeleting] = useState<Record<string, unknown> | null>(null)

  async function refresh() {
    if (!schema) return
    setLoading(true)
    const data = await listEntities<Record<string, unknown>>(schema.apiPath)
    setRows(data)
    setLoading(false)
  }

  useEffect(() => {
    refresh()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entityKey])

  if (!schema) return <p>Unknown entity: {entityKey}</p>

  function openAdd() {
    const defaults = schema!.formFields.filter((f) => f.defaultValue !== undefined)
    setEditing(Object.fromEntries(defaults.map((f) => [f.key, f.defaultValue])))
    setShowModal(true)
  }

  function openEdit(row: Record<string, unknown>) {
    setEditing(row)
    setShowModal(true)
  }

  async function handleSave(values: Record<string, unknown>) {
    // schema is guaranteed defined here - this closure is only ever invoked from
    // elements rendered after the `if (!schema) return` guard above.
    const apiPath = schema!.apiPath
    if (editing?.id) {
      await updateEntity(apiPath, Number(editing.id), values)
    } else {
      await createEntity(apiPath, values)
    }
    await refresh()
  }

  async function handleDelete(row: Record<string, unknown>) {
    await deleteEntity(schema!.apiPath, Number(row.id))
    await refresh()
  }

  return (
    <div>
      <div className="page-header">
        <h2>{schema.title}</h2>
        <button className="primary" onClick={openAdd}>
          Add {schema.singular}
        </button>
      </div>
      {loading ? (
        <SkeletonTable />
      ) : (
        <EntityTable
          schema={schema}
          rows={rows}
          onEdit={openEdit}
          onDelete={setDeleting}
          extraActions={
            entityKey === 'trainers'
              ? (row) => <button onClick={() => navigate(`/trainers/${row.id}`)}>Students</button>
              : undefined
          }
        />
      )}
      {deleting && (
        <ConfirmDialog
          title={`Delete ${deleting.name ?? deleting.promotion_name ?? `this ${schema.singular}`}?`}
          message={schema.deleteNote}
          onConfirm={() => handleDelete(deleting)}
          onClose={() => setDeleting(null)}
        />
      )}
      {showModal && editing && (
        <EntityModal schema={schema} initial={editing} onSave={handleSave} onClose={() => setShowModal(false)} />
      )}
    </div>
  )
}

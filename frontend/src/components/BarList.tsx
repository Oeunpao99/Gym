interface BarListProps {
  title: string
  rows: { label: string; count: number }[]
}

/** Horizontal bars for one measure; every row prints its value, so no axis or legend is needed. */
export function BarList({ title, rows }: BarListProps) {
  const max = Math.max(1, ...rows.map((r) => r.count))
  const total = rows.reduce((sum, r) => sum + r.count, 0)
  return (
    <section className="panel">
      <h3>{title}</h3>
      {rows.length === 0 && <p className="my-3.5 text-muted">No members yet.</p>}
      <ul className="mt-2.5">
        {rows.map((r) => (
          <li key={r.label} className="grid grid-cols-[1fr_auto] gap-x-3 gap-y-1.5 py-1.75" title={`${r.label}: ${r.count} of ${total} members`}>
            <span className="truncate">{r.label || 'Unassigned'}</span>
            <span className="col-span-full row-start-2 h-1 rounded-xs bg-tint">
              <span className="block h-full rounded-xs bg-accent" style={{ width: `${(r.count / max) * 100}%` }} />
            </span>
            <span className="text-right font-semibold tabular-nums">{r.count}</span>
          </li>
        ))}
      </ul>
    </section>
  )
}

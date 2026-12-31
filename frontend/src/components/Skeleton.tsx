import { StatGrid } from './StatTile'

/** One grey, shimmering placeholder. Give it a size with utilities. */
export function Bone({ className = '' }: { className?: string }) {
  return <span className={`bone ${className}`} aria-hidden="true" />
}

function Loading({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <div className={className} role="status">
      <span className="sr-only">Loading</span>
      {children}
    </div>
  )
}

/** A picture, a name with a small second line, and a value at the end. */
function PersonBones({ index }: { index: number }) {
  return (
    <>
      <Bone className="size-7.5 shrink-0 rounded-lg" />
      <span className="flex flex-1 flex-col gap-1.75">
        {/* Uneven widths look like names instead of a grid. */}
        <Bone className={`h-3 ${['w-32', 'w-24', 'w-28'][index % 3]}`} />
        <Bone className="h-2.5 w-20" />
      </span>
    </>
  )
}

export function SkeletonList({ rows = 4 }: { rows?: number }) {
  return (
    <Loading>
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex items-center gap-3 px-2.5 py-2.25">
          <PersonBones index={i} />
          <Bone className="h-3 w-14" />
        </div>
      ))}
    </Loading>
  )
}

export function SkeletonTable({ rows = 8 }: { rows?: number }) {
  return (
    <Loading className="mb-7 overflow-hidden rounded-xl border border-line bg-surface">
      <div className="h-9.5 border-b border-line bg-surface-alt" />
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex items-center gap-3 border-b border-line px-3 py-3 last:border-b-0">
          <PersonBones index={i} />
          <Bone className="h-3 w-20 max-sm:w-14" />
          <Bone className="ml-10 h-3 w-24 max-sm:hidden" />
          <Bone className="ml-10 h-7.5 w-36 rounded-lg max-desk:hidden" />
        </div>
      ))}
    </Loading>
  )
}

/** A whole page: heading, stat tiles and a table, with room for a chart if there is one. */
export function SkeletonPage({ chart = false }: { chart?: boolean }) {
  return (
    <Loading>
      <div className="mb-6 flex flex-col gap-2.5">
        <Bone className="h-6 w-40" />
        <Bone className="h-3 w-56" />
      </div>
      <StatGrid>
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className="flex flex-col gap-3.5 px-4.5 py-4 shadow-[-1px_-1px_0_var(--color-line)]">
            <Bone className="h-3 w-24" />
            <Bone className="h-7 w-16" />
          </div>
        ))}
      </StatGrid>
      {chart && <Bone className="mb-4 h-80 w-full rounded-xl" />}
      <SkeletonTable rows={chart ? 4 : 6} />
    </Loading>
  )
}

export function SkeletonInvoice() {
  return (
    <Loading>
      <div className="mb-6 flex flex-col gap-2.5">
        <Bone className="h-6 w-48" />
        <Bone className="h-3 w-36" />
      </div>
      <div className="flex flex-col gap-8 rounded-xl border border-line bg-surface p-7 max-sm:p-4">
        <div className="flex justify-between gap-6">
          <Bone className="h-10 w-36" />
          <Bone className="h-10 w-24" />
        </div>
        <Bone className="h-20 w-full" />
        <Bone className="h-36 w-full" />
        <Bone className="h-12 w-40 self-end" />
      </div>
    </Loading>
  )
}

export function SkeletonLead() {
  return (
    <Loading className="grid gap-8 desk:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
      <div className="flex flex-col gap-5">
        <Bone className="h-10 w-full" />
        <Bone className="h-44 w-full" />
        <Bone className="h-24 w-full" />
      </div>
      <div className="flex flex-col gap-3">
        <Bone className="h-12 w-3/5 rounded-2xl" />
        <Bone className="h-9 w-2/5 self-end rounded-2xl" />
        <Bone className="h-16 w-3/5 rounded-2xl" />
        <Bone className="h-9 w-1/3 self-end rounded-2xl" />
      </div>
    </Loading>
  )
}

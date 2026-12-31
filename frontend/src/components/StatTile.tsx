const TONES = {
  green: 'text-good',
  yellow: 'text-warn',
  blue: 'text-info',
  red: 'text-bad',
  neutral: 'text-muted',
}

export interface StatTileProps {
  label: string
  value: number | string
  icon?: React.ReactNode
  tone?: keyof typeof TONES
  subtitle?: string
}

/** The bordered strip that holds a row of stat tiles. */
export function StatGrid({ children }: { children: React.ReactNode }) {
  return (
    <div className="mb-4 grid grid-cols-[repeat(auto-fit,minmax(170px,1fr))] overflow-hidden rounded-xl border border-line bg-surface max-desk:grid-cols-[1fr_1fr]">
      {children}
    </div>
  )
}

export function StatTile({ label, value, icon, tone = 'neutral', subtitle }: StatTileProps) {
  return (
    <div className="px-4.5 py-4 shadow-[-1px_-1px_0_var(--color-line)] max-desk:p-3.5 max-desk:last:odd:col-span-full">
      <div className="flex items-center gap-1.75 text-[13px] text-muted">
        {icon && <span className={`inline-flex ${TONES[tone]}`}>{icon}</span>}
        {label}
      </div>
      <div className="mt-2 text-[28px] leading-[1.2] font-semibold tracking-[-0.03em]">{value}</div>
      {subtitle && <div className="mt-1 text-[12.5px] text-muted">{subtitle}</div>}
    </div>
  )
}

import { useState } from 'react'
import type { MonthlyActivity } from '../types'
import { formatPrice } from '../utils/money'

const TICKS = 4

/** Smallest "round" axis maximum that splits into whole-number ticks. */
function axisMax(peak: number): number {
  const rough = Math.max(1, peak / TICKS)
  const magnitude = 10 ** Math.floor(Math.log10(rough))
  const step = [1, 2, 3, 5, 10].map((m) => m * magnitude).find((s) => s >= rough) ?? rough
  return step * TICKS
}

function monthName(month: string, options: Intl.DateTimeFormatOptions): string {
  const [year, number] = month.split('-').map(Number)
  return new Date(year, number - 1, 1).toLocaleDateString('en', options)
}

const axisLabel = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  notation: 'compact',
  maximumFractionDigits: 1,
})

/** Income per month as bars, with the counts behind it on hover or in the table. */
export function MonthlyChart({ data }: { data: MonthlyActivity[] }) {
  const [months, setMonths] = useState(6)
  const [asTable, setAsTable] = useState(false)
  const [activeMonth, setActiveMonth] = useState<string | null>(null)

  const rows = data.slice(-months)
  const max = axisMax(Math.max(0, ...rows.map((r) => r.sales)))
  const ticks = Array.from({ length: TICKS + 1 }, (_, i) => (max / TICKS) * (TICKS - i))
  // With nothing hovered or focused, the current month stays highlighted.
  const highlighted = activeMonth ?? rows[rows.length - 1]?.month

  return (
    <section className="panel flex flex-col">
      <div className="mb-5 flex flex-wrap items-center gap-x-3.5 gap-y-2">
        <h3>Sales by month</h3>
        <div className="ml-auto flex gap-2">
          <button className="px-2.5 py-1.5 text-[12.5px]" aria-pressed={asTable} onClick={() => setAsTable((v) => !v)}>
            {asTable ? 'View chart' : 'View table'}
          </button>
          <select
            className="px-2.5 py-1.5 text-[12.5px]"
            aria-label="Period"
            value={months}
            onChange={(e) => setMonths(Number(e.target.value))}
          >
            <option value={6}>Last 6 months</option>
            <option value={12}>Last 12 months</option>
          </select>
        </div>
      </div>

      {asTable ? (
        <table>
          <thead>
            <tr>
              <th>Month</th>
              <th>Sales</th>
              <th>Packages sold</th>
              <th>New members</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.month}>
                <td>{monthName(r.month, { month: 'long', year: 'numeric' })}</td>
                <td>{formatPrice(r.sales)}</td>
                <td>{r.packages_sold}</td>
                <td>{r.joined}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <div className="relative min-h-75 flex-1 pl-12">
          <div
            className="absolute inset-0 bottom-7.5 flex flex-col justify-between text-[12px] text-muted"
            aria-hidden="true"
          >
            {ticks.map((t) => (
              <div key={t} className="ml-12 h-0 border-t border-line">
                <span className="absolute left-0 -translate-y-1/2 tabular-nums">{axisLabel.format(t)}</span>
              </div>
            ))}
          </div>
          <div className="absolute inset-0 left-12 flex" onMouseLeave={() => setActiveMonth(null)}>
            {rows.map((r, i) => {
              const fullName = monthName(r.month, { month: 'long', year: 'numeric' })
              return (
                <div
                  key={r.month}
                  className={`relative flex min-w-0 flex-1 flex-col items-center before:absolute before:inset-x-[6%] before:inset-y-0 before:rounded-lg before:content-[''] ${
                    r.month === highlighted ? 'before:bg-accent/10' : ''
                  }`}
                  tabIndex={0}
                  role="img"
                  aria-label={`${fullName}: ${formatPrice(r.sales)} from ${r.packages_sold} packages`}
                  onMouseEnter={() => setActiveMonth(r.month)}
                  onFocus={() => setActiveMonth(r.month)}
                  onBlur={() => setActiveMonth(null)}
                >
                  <div className="relative flex w-full flex-1 items-end justify-center gap-0.5">
                    <span
                      className="w-[40%] max-w-9 rounded-t-sm bg-accent"
                      style={{ height: `${(r.sales / max) * 100}%` }}
                    />
                  </div>
                  <span
                    className={`relative h-7.5 text-[12px] leading-7.5 ${
                      r.month === highlighted ? 'font-semibold text-ink' : 'text-muted'
                    }`}
                  >
                    {monthName(r.month, { month: 'short' })}
                  </span>
                  {r.month === activeMonth && (
                    <div
                      className={`pointer-events-none absolute top-3 z-5 w-43 rounded-lg border border-line bg-surface px-3.25 py-2.75 text-[12.5px] text-muted shadow-popover ${
                        i < rows.length / 2 ? 'left-[calc(100%-4px)]' : 'right-[calc(100%-4px)]'
                      }`}
                    >
                      <strong className="font-semibold text-ink">{fullName}</strong>
                      <div className="mt-1.5 flex items-center gap-1.75">
                        Sales
                        <b className="ml-auto font-semibold text-ink">{formatPrice(r.sales)}</b>
                      </div>
                      <div className="mt-1.5 flex items-center gap-1.75">
                        Packages sold
                        <b className="ml-auto font-semibold text-ink">{r.packages_sold}</b>
                      </div>
                      <div className="mt-1.5 flex items-center gap-1.75">
                        New members
                        <b className="ml-auto font-semibold text-ink">{r.joined}</b>
                      </div>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      )}
    </section>
  )
}

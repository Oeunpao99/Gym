import { useEffect, useMemo, useState } from 'react'
import { getReportsSummary } from '../../api/reports'
import { BarList } from '../../components/BarList'
import { MonthlyChart } from '../../components/MonthlyChart'
import { StatGrid, StatTile } from '../../components/StatTile'
import { IconAlert, IconCard, IconPeople, IconScanner } from '../../components/icons'
import { FitTable } from '../../components/FitTable'
import { formatPrice } from '../../utils/money'
import type { ReportsSummary } from '../../types'
import { SkeletonPage } from '../../components/Skeleton'

export function DashboardPage() {
  const [summary, setSummary] = useState<ReportsSummary | null>(null)
  const [search, setSearch] = useState('')
  const [branchFilter, setBranchFilter] = useState('')

  useEffect(() => {
    getReportsSummary().then(setSummary)
  }, [])

  const filteredCheckins = useMemo(() => {
    if (!summary) return []
    return summary.recent_checkins.filter((c) => {
      if (branchFilter && c.branch !== branchFilter) return false
      // Refused scans are logged too, but they are not check-ins.
      if (c.result !== 'allowed') return false
      if (search) {
        const haystack = `${c.member_name ?? ''} ${c.member_code ?? ''}`.toLowerCase()
        if (!haystack.includes(search.toLowerCase())) return false
      }
      return true
    })
  }, [summary, branchFilter, search])

  const branches = useMemo(
    () => Array.from(new Set(summary?.recent_checkins.map((c) => c.branch).filter(Boolean) as string[])),
    [summary],
  )

  if (!summary) {
    return <SkeletonPage chart />
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Dashboard</h2>
          <p className="page-subtitle">Members, visits and sales.</p>
        </div>
      </div>

      <StatGrid>
        <StatTile label="In the gym now" value={summary.in_gym} icon={<IconScanner size={20} />} tone="blue" />
        <StatTile
          label="Active members"
          value={summary.active_members}
          icon={<IconPeople size={20} />}
          tone="green"
          subtitle={`${summary.checkins_today} check-ins today`}
        />
        <StatTile
          label="Sales this month"
          value={formatPrice(summary.sales_this_month)}
          icon={<IconCard size={20} />}
          tone="neutral"
          subtitle={`${formatPrice(summary.sales_today)} today`}
        />
        <StatTile
          label="Low hours"
          value={summary.low_hours}
          icon={<IconAlert size={20} />}
          tone="yellow"
          subtitle="5 hours or less"
        />
        <StatTile label="No hours" value={summary.no_hours} icon={<IconAlert size={20} />} tone="red" />
      </StatGrid>

      <div className="mb-7 grid grid-cols-[minmax(0,1.9fr)_minmax(0,1fr)] gap-4 max-desk:grid-cols-1">
        <MonthlyChart data={summary.monthly_activity} />
        <div className="flex flex-col gap-4">
          <BarList title="Members by package" rows={summary.by_membership_type} />
          {summary.by_branch.length > 1 && <BarList title="Members by branch" rows={summary.by_branch} />}
        </div>
      </div>

      <div className="page-header">
        <div>
          <h3>Recent Check-ins</h3>
          <p className="page-subtitle">The latest members to check in.</p>
        </div>
      </div>
      <div className="mb-3.5 flex flex-wrap gap-2.5">
        <input
          className="flex-[1_1_240px]"
          placeholder="Search name/code..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        {branches.length > 1 && (
          <select value={branchFilter} onChange={(e) => setBranchFilter(e.target.value)}>
            <option value="">All branches</option>
            {branches.map((b) => (
              <option key={b} value={b}>
                {b}
              </option>
            ))}
          </select>
        )}
      </div>

      <FitTable>
          <thead>
            <tr>
              <th>Member</th>
              <th>Code</th>
              {branches.length > 1 && <th>Branch</th>}
              <th>Checked in at</th>
            </tr>
          </thead>
          <tbody>
            {filteredCheckins.map((c) => (
              <tr key={c.id}>
                <td>{c.member_name ?? '—'}</td>
                <td>{c.member_code}</td>
                {branches.length > 1 && <td>{c.branch}</td>}
                <td>{new Date(c.scanned_at).toLocaleString()}</td>
              </tr>
            ))}
            {filteredCheckins.length === 0 && (
              <tr>
                <td colSpan={4} className="empty-row">
                  No check-ins yet.
                </td>
              </tr>
            )}
          </tbody>
        </FitTable>
    </div>
  )
}

import { useEffect, useRef, useState } from 'react'
import { isAxiosError } from 'axios'
import { listEntities } from '../../api/entities'
import { listMembers } from '../../api/members'
import { checkIn, checkOut, errorMessage, listVisits, lookupVisit } from '../../api/visits'
import { Avatar } from '../../components/Avatar'
import { VerifiedBurst } from '../../components/VerifiedBurst'
import { BuyPackageModal } from './members/BuyPackageModal'
import { FitTable } from '../../components/FitTable'
import type { Branch, Member, Visit, VisitLookup } from '../../types'
import { formatBalance, formatClock, formatDateTime, formatMinutes, minutesSince } from '../../utils/time'
import { SkeletonList, SkeletonTable } from '../../components/Skeleton'

const BRANCH_KEY = 'gym_desk_branch'
const REFRESH_MS = 30_000
const TYPING_PAUSE_MS = 200
const MAX_MATCHES = 8
// Long enough to see the ring turn, even when the server answers at once.
const MIN_SPIN_MS = 600
// How long the tick stays after a check-in before the circle offers check out.
const TICK_MS = 1500

const OFFLINE = { text: 'Cannot reach the server. Please try again.', ok: false }

export function ScannerPage() {
  const [branches, setBranches] = useState<Branch[]>([])
  const [branch, setBranch] = useState(localStorage.getItem(BRANCH_KEY) ?? '')
  const [query, setQuery] = useState('')
  // null until the first results for the typed text arrive.
  const [matches, setMatches] = useState<Member[] | null>(null)
  const [selected, setSelected] = useState<VisitLookup | null>(null)
  const [leftAt, setLeftAt] = useState('')
  const [fixingTime, setFixingTime] = useState(false)
  const [inside, setInside] = useState<Visit[] | null>(null)
  const [recent, setRecent] = useState<Visit[] | null>(null)
  const [notice, setNotice] = useState<{ text: string; ok: boolean } | null>(null)
  const [buying, setBuying] = useState(false)
  const [busy, setBusy] = useState(false)
  // The visit just saved, shown as verified until staff start on the next member.
  const [done, setDone] = useState<VisitLookup | null>(null)
  // The visit that was just started, or null when the last save was a check-out.
  const [started, setStarted] = useState<Visit | null>(null)
  const [now, setNow] = useState(() => Date.now())
  const searchRef = useRef<HTMLInputElement>(null)

  async function refreshVisits() {
    const [active, latest] = await Promise.all([listVisits({ active: true }), listVisits({ limit: 20 })])
    setInside(active)
    setRecent(latest.filter((v) => v.checked_out_at))
    setNow(Date.now())
  }

  useEffect(() => {
    listEntities<Branch>('/api/branches').then((rows) => {
      setBranches(rows)
      setBranch((current) => (rows.some((b) => b.name === current) ? current : (rows[0]?.name ?? '')))
    })
    refreshVisits()
    const timer = setInterval(() => refreshVisits().catch(() => {}), REFRESH_MS)
    return () => clearInterval(timer)
  }, [])

  // Search while typing. The cleanup drops results that arrive after the text has changed.
  useEffect(() => {
    const search = query.trim()
    if (!search) return
    let stale = false
    const timer = setTimeout(() => {
      listMembers({ search, limit: MAX_MATCHES })
        .then((found) => !stale && setMatches(found))
        .catch(() => !stale && setNotice(OFFLINE))
    }, TYPING_PAUSE_MS)
    return () => {
      stale = true
      clearTimeout(timer)
    }
  }, [query])

  // After the tick, the same member is ready to check out. Moving on to someone else cancels this.
  useEffect(() => {
    if (!done || !started) return
    const timer = setTimeout(() => {
      setNow(Date.now())
      setSelected({ ...done, open_visit: started })
      setDone(null)
    }, TICK_MS)
    return () => clearTimeout(timer)
  }, [done, started])

  function handleType(text: string) {
    setDone(null)
    setQuery(text)
    setSelected(null)
    setNotice(null)
    if (!text.trim()) setMatches(null)
  }

  function changeBranch(name: string) {
    setBranch(name)
    localStorage.setItem(BRANCH_KEY, name)
  }

  function reset() {
    setSelected(null)
    setMatches(null)
    setLeftAt('')
    setFixingTime(false)
    setQuery('')
    searchRef.current?.focus()
  }

  async function select(code: string) {
    const found = await lookupVisit(code)
    setDone(null)
    setSelected(found)
    setMatches(null)
    setLeftAt('')
    setFixingTime(false)
    setNotice(null)
    setQuery('')
    setNow(Date.now())
  }

  function choose(code: string) {
    select(code).catch(() => setNotice(OFFLINE))
  }

  /** Enter: an exact code (typed or from a barcode scanner) wins, otherwise a single match. */
  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const value = query.trim()
    if (!value) return
    try {
      await select(value)
    } catch (err) {
      if (!isAxiosError(err) || err.response?.status !== 404) setNotice(OFFLINE)
      else if (matches?.length === 1) choose(matches[0].member_code)
    }
  }

  async function handlePress() {
    if (!selected || busy) return
    const { member, open_visit: visit } = selected
    setBusy(true)
    setNotice(null)
    const spin = new Promise((resolve) => setTimeout(resolve, MIN_SPIN_MS))
    try {
      if (visit) {
        const [ended] = await Promise.all([checkOut(visit.id, leftAt ? new Date(leftAt) : undefined), spin])
        setStarted(null)
        const balance = ended.minutes_left === null ? '' : ` ${formatBalance(ended.minutes_left)}.`
        setNotice({
          text: `${member.name} checked out. ${formatMinutes(ended.minutes_used ?? 0)} used.${balance}`,
          ok: true,
        })
      } else {
        const [opened] = await Promise.all([checkIn(member.id, branch), spin])
        setStarted(opened)
        setNotice({ text: `${member.name} checked in at ${formatClock(opened.checked_in_at)}.`, ok: true })
      }
      reset()
      setDone(selected)
    } catch (err) {
      setNotice({ text: errorMessage(err, 'That did not save. Please try again.'), ok: false })
    } finally {
      setBusy(false)
      refreshVisits().catch(() => {})
    }
  }

  const shown = selected ?? done
  const visit = shown?.open_visit ?? null
  const blocked = selected !== null && !visit && !selected.can_check_in

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Check in</h2>
          <p className="page-subtitle">Record when members arrive and leave.</p>
        </div>
        {branches.length > 1 && (
          <select aria-label="Branch" value={branch} onChange={(e) => changeBranch(e.target.value)}>
            {branches.map((b) => (
              <option key={b.id} value={b.name}>
                {b.name}
              </option>
            ))}
          </select>
        )}
      </div>

      <div className="mb-7 grid grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] gap-4 max-desk:grid-cols-1">
        <section className="panel">
          <form className="relative" role="search" onSubmit={handleSubmit}>
            <input
              className="w-full px-3.5 py-3"
              ref={searchRef}
              value={query}
              onChange={(e) => handleType(e.target.value)}
              placeholder="Member code, name or phone"
              aria-label="Member code, name or phone"
              autoComplete="off"
              autoFocus
            />
            {!matches && query.trim() && !notice && (
              <div className="absolute inset-x-0 top-[calc(100%+6px)] z-10 rounded-xl border border-line bg-surface p-1.5 shadow-popover">
                <SkeletonList />
              </div>
            )}
            {matches && query.trim() && (
              <ul className="absolute inset-x-0 top-[calc(100%+6px)] z-10 rounded-xl border border-line bg-surface p-1.5 shadow-popover">
                {matches.map((m) => (
                  <li key={m.id}>
                    <button
                      type="button"
                      className="w-full justify-between border-transparent px-2.5 py-1.75 text-left shadow-none focus-visible:-outline-offset-2"
                      onClick={() => choose(m.member_code)}
                    >
                      <span className="person min-w-0">
                        <Avatar name={m.name} photoUrl={m.photo_url} />
                        <span className="min-w-0">
                          {m.name}
                          <small className="truncate">
                            {[m.member_code, m.phone, m.branch].filter(Boolean).join(' · ')}
                          </small>
                        </span>
                      </span>
                      <span className="text-[12.5px] font-normal text-muted">
                        {inside?.some((v) => v.member_id === m.id) ? 'In the gym' : formatBalance(m.minutes_left)}
                      </span>
                    </button>
                  </li>
                ))}
                {matches.length === 0 && <li className="px-2.5 py-3 text-muted">No member found.</li>}
              </ul>
            )}
          </form>

          <div className="flex min-h-110 flex-col items-center justify-center gap-4.5 pt-6 pb-2 text-center">
            {shown && (
              <div>
                <Avatar name={shown.member.name} photoUrl={shown.member.photo_url} size="lg" />
                <h3 className="mt-2 mb-1 text-[22px]">{shown.member.name}</h3>
                <p className="text-muted">
                  {shown.member.member_code} · {shown.member.membership_type}
                  {selected && ` · ${formatBalance(selected.member.minutes_left)}`}
                </p>
              </div>
            )}

            <button
              key={shown?.member.id ?? 'none'}
              className={`punch ${visit ? 'punch-out' : 'punch-in'}${busy ? ' punch-busy' : ''}${done ? ' punch-done' : ''}`}
              disabled={!shown || blocked || !branch}
              aria-busy={busy}
              onClick={handlePress}
              autoFocus={selected !== null}
            >
              {done ? (
                <>
                  <span className="sr-only">Saved</span>
                  <VerifiedBurst />
                </>
              ) : (
                <>
                  <span className="punch-label">{visit ? 'Check out' : 'Check in'}</span>
                  {visit && <span>{formatMinutes(minutesSince(visit.checked_in_at, now))} inside</span>}
                </>
              )}
            </button>

            {!shown && !notice && <p className="text-muted">Find a member to start.</p>}
            {blocked && (
              <>
                <p className="rounded-lg bg-bad-soft px-3.5 py-2.5 font-medium text-bad" role="alert">
                  {selected.message}
                </p>
                <button className="primary" onClick={() => setBuying(true)}>
                  Buy hours
                </button>
              </>
            )}
            {selected && visit && !fixingTime && (
              <button className="ghost underline underline-offset-2" onClick={() => setFixingTime(true)}>
                Forgot to check out?
              </button>
            )}
            {selected && visit && fixingTime && (
              <label className="flex flex-col items-center gap-2 text-muted">
                When did they leave? Only time up to then is used.
                <input type="datetime-local" value={leftAt} onChange={(e) => setLeftAt(e.target.value)} autoFocus />
              </label>
            )}
            {notice && (
              <p
                className={`rounded-lg px-3.5 py-2.5 font-medium ${
                  notice.ok ? 'bg-good-soft text-good' : 'bg-bad-soft text-bad'
                }`}
                role="status"
              >
                {notice.text}
              </p>
            )}
          </div>
        </section>

        <section className="panel">
          <h3>
            In the gym now {inside && <span className="count">{inside.length}</span>}
          </h3>
          {!inside && <SkeletonList rows={3} />}
          {inside?.length === 0 && <p className="my-3.5 text-muted">Nobody is checked in.</p>}
          <ul className="mt-2.5">
            {inside?.map((v) => (
              <li key={v.id} className="flex items-center gap-3 border-b border-line py-2.5 last:border-b-0">
                <span className="person min-w-0 flex-1">
                  <Avatar name={v.member_name} photoUrl={v.photo_url} />
                  <span>
                    {v.member_name}
                    <small>
                      {v.branch} · since {formatDateTime(v.checked_in_at)}
                    </small>
                  </span>
                </span>
                <strong className="font-semibold tabular-nums">
                  {formatMinutes(minutesSince(v.checked_in_at, now))}
                </strong>
                <button className="px-2.5 py-1.5 text-[12.5px]" onClick={() => choose(v.member_code)}>
                  Select
                </button>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <h3 className="mb-3">Recent visits</h3>
      {!recent ? (
        <SkeletonTable rows={5} />
      ) : (
        <FitTable>
          <thead>
            <tr>
              <th>Member</th>
              {branches.length > 1 && <th>Branch</th>}
              <th>Check in</th>
              <th>Check out</th>
              <th>Time used</th>
              <th>Hours left</th>
            </tr>
          </thead>
          <tbody>
            {recent.map((v) => (
              <tr key={v.id}>
                <td>
                  <span className="person">
                    <Avatar name={v.member_name} photoUrl={v.photo_url} />
                    <span>
                      {v.member_name}
                      <small>{v.member_code}</small>
                    </span>
                  </span>
                </td>
                {branches.length > 1 && <td>{v.branch}</td>}
                <td>{formatDateTime(v.checked_in_at)}</td>
                <td>{v.checked_out_at && formatDateTime(v.checked_out_at)}</td>
                <td>{formatMinutes(v.minutes_used ?? 0)}</td>
                <td>{formatBalance(v.minutes_left)}</td>
              </tr>
            ))}
            {recent.length === 0 && (
              <tr>
                <td colSpan={6} className="empty-row">
                  No completed visits yet.
                </td>
              </tr>
            )}
          </tbody>
        </FitTable>
      )}
      {buying && selected && (
        <BuyPackageModal
          member={selected.member}
          onClose={() => setBuying(false)}
          onSaved={() => choose(selected.member.member_code)}
        />
      )}
    </div>
  )
}

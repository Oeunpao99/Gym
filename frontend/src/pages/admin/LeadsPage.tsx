import { useCallback, useEffect, useState } from 'react'
import { deleteLead, getBotStatus, listLeads } from '../../api/leads'
import { errorMessage } from '../../api/visits'
import { Avatar } from '../../components/Avatar'
import { ConfirmDialog } from '../../components/ConfirmDialog'
import { StatGrid, StatTile } from '../../components/StatTile'
import { FitTable } from '../../components/FitTable'
import { StatusBadge } from '../../components/StatusBadge'
import type { BotStatus, Lead } from '../../types'
import { formatDate } from '../../utils/time'
import { BotPanel } from './leads/BotPanel'
import { LeadModal } from './leads/LeadModal'
import { MemberFormModal } from './members/MemberFormModal'
import { SkeletonPage } from '../../components/Skeleton'

const REFRESH_MS = 8000

export function LeadsPage() {
  const [leads, setLeads] = useState<Lead[] | null>(null)
  const [bot, setBot] = useState<BotStatus | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [stage, setStage] = useState('')
  const [rating, setRating] = useState('')
  const [openId, setOpenId] = useState<number | null>(null)
  const [converting, setConverting] = useState<Lead | null>(null)
  const [deleting, setDeleting] = useState<Lead | null>(null)

  const refresh = useCallback(async () => {
    try {
      const [rows, status] = await Promise.all([listLeads(), getBotStatus()])
      setLeads(rows)
      setBot(status)
      setError(null)
    } catch (err) {
      setError(errorMessage(err, 'Cannot load the leads. Trying again...'))
    }
  }, [])

  useEffect(() => {
    refresh()
    const timer = setInterval(refresh, REFRESH_MS)
    return () => clearInterval(timer)
  }, [refresh])

  if (!leads || !bot) {
    return error ? (
      <p className="error-text">{error}</p>
    ) : (
      <SkeletonPage />
    )
  }

  const qualified = leads.filter((l) => l.rating !== 'Unfinished').length
  const customers = leads.filter((l) => l.stage === 'Customer').length
  const share = (count: number) => (leads.length ? `${Math.round((count / leads.length) * 100)}% of leads` : undefined)
  const shown = leads.filter((l) => (!stage || l.stage === stage) && (!rating || l.rating === rating))

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Leads</h2>
          <p className="page-subtitle">
            People who chatted with your Telegram bot, and how far they are to becoming customers.
          </p>
        </div>
      </div>
      {error && <p className="error-text">{error}</p>}
      <BotPanel bot={bot} onChange={setBot} />

      <StatGrid>
        <StatTile label="Started a chat" value={leads.length} />
        <StatTile label="Answered the questions" value={qualified} subtitle={share(qualified)} />
        <StatTile
          label="Hot, not yet customers"
          value={leads.filter((l) => l.rating === 'Hot' && !['Customer', 'Lost'].includes(l.stage)).length}
        />
        <StatTile label="Waiting for a reply" value={leads.filter((l) => l.needs_reply).length} />
        <StatTile label="Became customers" value={customers} subtitle={share(customers)} />
      </StatGrid>

      <div className="my-3.5 flex flex-wrap gap-2.5">
        <select value={stage} onChange={(e) => setStage(e.target.value)} aria-label="Stage">
          <option value="">All stages</option>
          {['New', 'Contacted', 'Customer', 'Lost'].map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
        <select value={rating} onChange={(e) => setRating(e.target.value)} aria-label="Interest">
          <option value="">All interest</option>
          {['Hot', 'Warm', 'Cold', 'Unfinished'].map((r) => (
            <option key={r}>{r}</option>
          ))}
        </select>
      </div>

      <FitTable>
          <thead>
            <tr>
              <th>Lead</th>
              <th>Interest</th>
              <th className="optional">Goal</th>
              <th className="optional">Wants to start</th>
              <th>Package</th>
              <th>Stage</th>
              <th className="optional">Since</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {shown.map((l) => (
              <tr key={l.id}>
                <td>
                  <span className="person">
                    <Avatar name={l.name} photoUrl={l.photo_url} />
                    <span>
                      {l.name}
                      {l.needs_reply && <span className="count ml-2">Waiting for reply</span>}
                      <small>
                        {(l.phone ?? l.telegram_username) && <>{l.phone ?? `@${l.telegram_username}`} · </>}
                        <a className="text-link" href={l.telegram_link} target="_blank" rel="noreferrer">
                          Telegram
                        </a>
                      </small>
                    </span>
                  </span>
                </td>
                <td>
                  <StatusBadge status={l.rating} />
                </td>
                <td className="optional max-w-50 truncate">{l.goal ?? '—'}</td>
                <td className="optional">{l.start_when ?? '—'}</td>
                <td>{l.package ?? '—'}</td>
                <td>
                  <StatusBadge status={l.stage} />
                </td>
                <td className="optional">{formatDate(l.created_at)}</td>
                <td className="actions-cell">
                  <button onClick={() => setOpenId(l.id)}>Open chat</button>
                  {!l.member_id && <button onClick={() => setConverting(l)}>Make customer</button>}
                  <button className="danger" onClick={() => setDeleting(l)}>
                    Delete
                  </button>
                </td>
              </tr>
            ))}
            {shown.length === 0 && (
              <tr>
                <td colSpan={8} className="empty-row">
                  {leads.length === 0 ? 'No leads yet. Share your bot link to get the first one.' : 'No leads match.'}
                </td>
              </tr>
            )}
          </tbody>
        </FitTable>

      {openId !== null && (
        <LeadModal
          leadId={openId}
          onClose={() => setOpenId(null)}
          onChanged={refresh}
          onConvert={(lead) => {
            setOpenId(null)
            setConverting(lead)
          }}
        />
      )}
      {converting && (
        <MemberFormModal member={null} lead={converting} onClose={() => setConverting(null)} onSaved={refresh} />
      )}
      {deleting && (
        <ConfirmDialog
          title={`Delete ${deleting.name}?`}
          message={`Their chat history is deleted too.${deleting.member_id ? ' Their membership stays.' : ''} This cannot be undone.`}
          onConfirm={async () => {
            await deleteLead(deleting.id)
            refresh()
          }}
          onClose={() => setDeleting(null)}
        />
      )}
    </div>
  )
}

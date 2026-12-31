import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { getLead, replyToLead, updateLead } from '../../../api/leads'
import { errorMessage } from '../../../api/visits'
import { Avatar } from '../../../components/Avatar'
import { CloseButton } from '../../../components/CloseButton'
import { MessageTicks } from '../../../components/MessageTicks'
import { IconSend } from '../../../components/icons'
import { StatusBadge } from '../../../components/StatusBadge'
import type { Lead, LeadDetail } from '../../../types'
import { formatDate, formatDateTime } from '../../../utils/time'
import { SkeletonLead } from '../../../components/Skeleton'

const REFRESH_MS = 5000
const SENDER = { lead: '', bot: 'Bot · ', staff: 'Staff · ' }

interface LeadModalProps {
  leadId: number
  onClose: () => void
  onChanged: () => void
  onConvert: (lead: Lead) => void
}

export function LeadModal({ leadId, onClose, onChanged, onConvert }: LeadModalProps) {
  const [lead, setLead] = useState<LeadDetail | null>(null)
  const [reply, setReply] = useState('')
  const [notes, setNotes] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const chatRef = useRef<HTMLUListElement>(null)

  const load = useCallback(() => getLead(leadId).then(setLead), [leadId])

  useEffect(() => {
    load().catch((err) => setError(errorMessage(err, 'Cannot load this lead. Please try again.')))
    // A missed refresh is not worth an error; the next one follows shortly.
    const timer = setInterval(() => load().catch(() => {}), REFRESH_MS)
    return () => clearInterval(timer)
  }, [load])

  const lastFromLead = Math.max(0, ...(lead?.messages ?? []).filter((m) => m.sender === 'lead').map((m) => m.id))
  const messageCount = lead?.messages.length
  useEffect(() => {
    chatRef.current?.scrollTo({ top: chatRef.current.scrollHeight })
  }, [messageCount])

  async function run(action: () => Promise<unknown>, fallback: string) {
    setBusy(true)
    setError(null)
    try {
      await action()
      await load()
      onChanged()
      return true
    } catch (err) {
      setError(errorMessage(err, fallback))
      return false
    } finally {
      setBusy(false)
    }
  }

  async function handleReply(e: React.FormEvent) {
    e.preventDefault()
    if (await run(() => replyToLead(leadId, reply), 'The message was not sent. Please try again.')) setReply('')
  }

  /** Enter sends and Shift+Enter starts a new line. Phone keyboards have no Shift+Enter, so there Enter is a new line. */
  function handleReplyKey(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    // While composing, Enter only confirms the word being typed.
    if (e.key !== 'Enter' || e.shiftKey || e.nativeEvent.isComposing) return
    if (window.matchMedia('(pointer: coarse)').matches) return
    e.preventDefault()
    if (!e.repeat && !busy && reply.trim()) e.currentTarget.form?.requestSubmit()
  }

  const steps = lead && [
    { label: 'Started chat', done: true, detail: formatDate(lead.created_at) },
    { label: 'Answered questions', done: lead.rating !== 'Unfinished', detail: lead.rating },
    {
      label: 'Contacted by staff',
      done: Boolean(lead.contacted_at),
      detail: lead.contacted_at ? formatDate(lead.contacted_at) : 'Not yet',
    },
    {
      label: 'Became a customer',
      done: Boolean(lead.converted_at),
      detail: lead.converted_at ? formatDate(lead.converted_at) : lead.stage === 'Lost' ? 'Lost' : 'Not yet',
    },
  ]

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal modal-wide" onClick={(e) => e.stopPropagation()}>
        <header className="sticky -top-6 z-10 -mt-1 flex items-start justify-between gap-3 bg-surface pt-1 pb-5 desk:static">
          <div className="flex min-w-0 items-center gap-3.5">
            {lead && (
              <>
                <Avatar name={lead.name} photoUrl={lead.photo_url} size="lg" />
                <div className="min-w-0">
                  <h3 className="mb-1.5! wrap-anywhere">{lead.name}</h3>
                  <p className="flex flex-wrap items-center gap-2 text-muted">
                    <StatusBadge status={lead.rating} />
                    <StatusBadge status={lead.stage} />
                    {lead.telegram_username && <span>@{lead.telegram_username}</span>}
                  </p>
                </div>
              </>
            )}
          </div>
          <CloseButton onClick={onClose} />
        </header>
        {!lead && !error && <SkeletonLead />}
        {lead && steps && (
          <>
            <div className="grid gap-8 max-desk:shrink-0 desk:min-h-0 desk:flex-1 desk:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
              <section className="scrollbar-none desk:min-h-0 desk:overflow-y-auto desk:p-1">
                {lead.bio && <p className="mb-5 wrap-anywhere text-muted">{lead.bio}</p>}

                <ol className="mb-6 grid grid-cols-4 gap-2">
                  {steps.map((s) => (
                    <li
                      key={s.label}
                      className={`border-t-3 pt-2 text-[12.5px] leading-snug ${s.done ? 'border-good' : 'border-line'}`}
                    >
                      <span className={s.done ? 'font-medium' : 'text-muted'}>{s.label}</span>
                      <span className="block text-muted">{s.detail}</span>
                    </li>
                  ))}
                </ol>

                <dl className="mb-5 grid grid-cols-[120px_1fr] gap-y-2 [&_dd]:font-medium [&_dd]:wrap-anywhere [&_dt]:text-muted">
                  <dt>Phone</dt>
                  <dd>{lead.phone ? <a href={`tel:${lead.phone}`}>{lead.phone}</a> : '—'}</dd>
                  <dt>Goal</dt>
                  <dd>{lead.goal ?? '—'}</dd>
                  <dt>Wants to start</dt>
                  <dd>{lead.start_when ?? '—'}</dd>
                  <dt>Package</dt>
                  <dd>{lead.package ?? (lead.rating === 'Unfinished' ? '—' : 'Not sure yet')}</dd>
                </dl>

                <div className="mb-6 flex flex-wrap gap-2">
                  {lead.member_id ? (
                    <Link className="text-link" to={`/members/${lead.member_id}/billing`}>
                      Open member and invoices
                    </Link>
                  ) : (
                    <>
                      <button className="primary" onClick={() => onConvert(lead)}>
                        Make customer
                      </button>
                      {lead.stage === 'New' && (
                        <button
                          disabled={busy}
                          onClick={() => run(() => updateLead(leadId, { stage: 'Contacted' }), 'That did not save.')}
                        >
                          Mark contacted
                        </button>
                      )}
                      {lead.stage !== 'Customer' && (
                        <button
                          disabled={busy}
                          onClick={() =>
                            run(
                              () => updateLead(leadId, { stage: lead.stage === 'Lost' ? 'New' : 'Lost' }),
                              'That did not save.',
                            )
                          }
                        >
                          {lead.stage === 'Lost' ? 'Reopen' : 'Mark lost'}
                        </button>
                      )}
                    </>
                  )}
                </div>

                <label className="form-field">
                  <span>Staff notes</span>
                  <textarea value={notes ?? lead.notes ?? ''} onChange={(e) => setNotes(e.target.value)} />
                </label>
                {notes !== null && notes !== (lead.notes ?? '') && (
                  <button
                    disabled={busy}
                    onClick={() => run(() => updateLead(leadId, { notes }), 'The notes did not save.')}
                  >
                    Save notes
                  </button>
                )}
              </section>
              <section className="flex min-h-0 flex-col">
                <div className="mb-2.5 flex items-baseline justify-between gap-3">
                  <h4>Telegram chat</h4>
                  <a className="text-link" href={lead.telegram_link} target="_blank" rel="noreferrer">
                    Open in Telegram
                  </a>
                </div>
                <ul
                  ref={chatRef}
                  className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto max-desk:max-h-100 rounded-xl border border-line bg-surface p-3"
                >
                  {lead.messages.map((m) => (
                    <li
                      key={m.id}
                      className={`max-w-[80%] rounded-[18px] px-3.5 py-2 leading-relaxed wrap-anywhere whitespace-pre-wrap ${
                        m.sender === 'lead' ? 'self-start bg-chat-them' : 'self-end bg-chat-us text-white'
                      }`}
                    >
                      {m.text}
                      <span
                        className={`mt-0.5 block text-[11.5px] ${m.sender === 'lead' ? 'text-muted' : 'text-white/90'}`}
                      >
                        {SENDER[m.sender]}
                        {formatDateTime(m.created_at)}
                        {m.sender !== 'lead' && <MessageTicks seen={m.id < lastFromLead} />}
                      </span>
                    </li>
                  ))}
                </ul>
                <form className="relative mt-3" onSubmit={handleReply}>
                  <textarea
                    className="block h-16 min-h-0! w-full pr-14!"
                    maxLength={2000}
                    value={reply}
                    onChange={(e) => setReply(e.target.value)}
                    onKeyDown={handleReplyKey}
                    placeholder="Reply in Telegram"
                    aria-label="Reply in Telegram"
                  />
                  <button
                    type="submit"
                    className="primary absolute right-2.5 bottom-2.5 size-9 p-0!"
                    disabled={busy || !reply.trim()}
                    aria-label="Send"
                    title="Send"
                  >
                    <IconSend size={18} />
                  </button>
                </form>
              </section>
            </div>
          </>
        )}
        {error && (
          <p className="error-text" role="alert">
            {error}
          </p>
        )}
      </div>
    </div>
  )
}

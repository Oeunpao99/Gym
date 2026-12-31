import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { listEntities } from '../api/entities'
import { getMember } from '../api/members'
import { getPurchase } from '../api/purchases'
import { errorMessage } from '../api/visits'
import { IconDumbbell } from '../components/icons'
import type { Branch, Member, Purchase } from '../types'
import { formatAmount } from '../utils/money'
import { formatDate } from '../utils/time'
import { SkeletonInvoice } from './Skeleton'

/** One invoice with its print button. The layout follows its own width, so it also fits beside a list. */
export function InvoiceView({ id }: { id: number }) {
  const [invoice, setInvoice] = useState<Purchase | null>(null)
  const [member, setMember] = useState<Member | null>(null)
  const [branch, setBranch] = useState<Branch | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let stale = false
    async function load() {
      setError(null)
      try {
        const purchase = await getPurchase(id)
        // The invoice still opens when the member or branch was deleted later.
        const [branches, buyer] = await Promise.all([
          listEntities<Branch>('/api/branches').catch(() => []),
          purchase.member_id ? getMember(purchase.member_id).catch(() => null) : null,
        ])
        if (stale) return
        setInvoice(purchase)
        setMember(buyer)
        setBranch(branches.find((b) => b.name === purchase.branch) ?? null)
      } catch (err) {
        if (!stale) setError(errorMessage(err, 'Cannot load this invoice. Please try again.'))
      }
    }
    load()
    return () => {
      stale = true
    }
  }, [id])

  // Browsers suggest the page title as the file name when saving a PDF.
  useEffect(() => {
    if (!invoice) return
    const title = document.title
    document.title = `${invoice.invoice_no} ${invoice.member_name}`
    return () => {
      document.title = title
    }
  }, [invoice])

  if (error) return <p className="error-text">{error}</p>
  if (!invoice) return <SkeletonInvoice />

  return (
    <div className="@container">
      <div className="page-header print:hidden">
        <div>
          <h2>Invoice {invoice.invoice_no}</h2>
          <p className="page-subtitle">
            {invoice.member_id ? (
              <Link className="text-link" to={`/members/${invoice.member_id}/billing`}>
                All invoices for {invoice.member_name}
              </Link>
            ) : (
              'This member was deleted.'
            )}
          </p>
        </div>
        <button className="primary" onClick={() => window.print()}>
          Print or save PDF
        </button>
      </div>

      <article className="invoice-sheet flex flex-col overflow-hidden rounded-xl border border-line bg-surface px-11 pt-10 pb-9 shadow-control @max-[700px]:px-7 @max-[460px]:px-5 @max-[700px]:pt-8">
        <header className="flex items-start justify-between gap-6 @max-[460px]:flex-col">
          <div className="flex items-start gap-3.5">
            <span className="flex size-13 shrink-0 items-center justify-center rounded-xl bg-accent text-white">
              <IconDumbbell size={32} />
            </span>
            <div className="leading-relaxed text-muted">
              <p className="text-[18px] leading-tight font-semibold tracking-[-0.015em] text-ink">P-Latte Gym</p>
              <p className="mt-1">{[invoice.branch, branch?.address].filter(Boolean).join(', ')}</p>
              {branch?.phone && <p>Tel: {branch.phone}</p>}
            </div>
          </div>
          <div className="@min-[460px]:text-right">
            <p className="text-[36px] leading-none font-semibold tracking-[-0.03em]">Invoice</p>
            <p className="mt-2.5 text-[15px] font-medium text-accent-text tabular-nums">{invoice.invoice_no}</p>
          </div>
        </header>

        <dl className="mt-10 grid grid-cols-[1.4fr_1fr_1fr] gap-6 @max-[460px]:grid-cols-2 [&_dd]:mt-1.5 [&_dd]:leading-relaxed [&_dd]:wrap-anywhere [&_dt]:text-[12.5px] [&_dt]:text-muted">
          <div className="@max-[460px]:col-span-full">
            <dt>Billed to</dt>
            <dd>
              <strong className="block text-[16px] font-semibold">{invoice.member_name}</strong>
              {[invoice.member_code, member?.phone, member?.email].filter(Boolean).map((line) => (
                <span key={line} className="block text-nav">
                  {line}
                </span>
              ))}
            </dd>
          </div>
          <div>
            <dt>Invoice date</dt>
            <dd className="font-medium">{formatDate(invoice.purchased_at)}</dd>
          </div>
          <div>
            <dt>Paid by</dt>
            <dd className="font-medium">
              {invoice.price > 0 ? (invoice.payment_method ?? 'Not recorded') : 'No charge'}
            </dd>
          </div>
        </dl>

        <table className="invoice-items mt-9">
          <thead>
            <tr>
              <th>Description</th>
              <th className="@max-[460px]:hidden">Qty</th>
              <th className="@max-[460px]:hidden">Unit price</th>
              <th>Amount</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>
                <strong className="font-semibold">{invoice.package} package</strong>
                <span className="block text-[13px] text-muted">
                  {invoice.hours === null ? 'Unlimited gym hours' : `${invoice.hours} gym hours`}
                  {invoice.promotion && `, promotion: ${invoice.promotion}`}
                </span>
              </td>
              <td className="@max-[460px]:hidden">1</td>
              <td className="@max-[460px]:hidden">{formatAmount(invoice.price)}</td>
              <td>{formatAmount(invoice.price)}</td>
            </tr>
            {invoice.bonus_hours > 0 && (
              <tr>
                <td>
                  <strong className="font-semibold">Bonus hours</strong>
                  <span className="block text-[13px] text-muted">{invoice.bonus_hours} gym hours, free</span>
                </td>
                <td className="@max-[460px]:hidden">1</td>
                <td className="@max-[460px]:hidden">{formatAmount(0)}</td>
                <td>{formatAmount(0)}</td>
              </tr>
            )}
          </tbody>
        </table>

        <div className="mt-6 flex items-center justify-between gap-6 @max-[460px]:flex-col-reverse @max-[460px]:items-stretch">
          <span className="-rotate-6 self-center rounded-lg border-3 border-good px-5 py-1.5 text-[26px] leading-tight font-semibold text-good @min-[460px]:ml-4">
            {invoice.price > 0 ? 'Paid' : 'Free'}
          </span>
          <dl className="w-75 tabular-nums @max-[460px]:w-full [&>div]:flex [&>div]:justify-between [&>div]:px-4 [&>div]:py-2">
            <div>
              <dt className="text-muted">Total</dt>
              <dd className="font-medium">{formatAmount(invoice.price)}</dd>
            </div>
            <div className="my-1.5 items-baseline rounded-lg bg-accent-soft py-3! font-semibold">
              <dt>Amount paid</dt>
              <dd className="text-[22px] leading-tight tracking-[-0.02em]">{formatAmount(invoice.price)}</dd>
            </div>
            <div>
              <dt className="text-muted">Balance due</dt>
              <dd className="font-medium">{formatAmount(0)}</dd>
            </div>
          </dl>
        </div>

        <div className="mt-auto">
          <div className="grid grid-cols-2 gap-16 pt-22 text-center text-[13px] text-muted @max-[460px]:gap-6">
            <p className="border-t border-control pt-2">Received by{invoice.sold_by && `: ${invoice.sold_by}`}</p>
            <p className="border-t border-control pt-2">Member signature</p>
          </div>
          <p className="mt-9 border-t border-line pt-4 text-center text-[13px] text-muted">
            Thank you for training with us.{branch?.phone && ` Questions about this invoice? Call ${branch.phone}.`}
          </p>
        </div>
      </article>
    </div>
  )
}

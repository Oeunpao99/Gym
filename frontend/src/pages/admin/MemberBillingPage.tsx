import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { getMember } from '../../api/members'
import { listPurchases } from '../../api/purchases'
import { errorMessage } from '../../api/visits'
import { Avatar } from '../../components/Avatar'
import { StatGrid, StatTile } from '../../components/StatTile'
import { FitTable } from '../../components/FitTable'
import type { Member, Purchase } from '../../types'
import { formatPrice } from '../../utils/money'
import { formatBalance, formatDate } from '../../utils/time'
import { BuyPackageModal } from './members/BuyPackageModal'
import { SkeletonPage } from '../../components/Skeleton'

export function MemberBillingPage() {
  const memberId = Number(useParams().id)
  const [member, setMember] = useState<Member | null>(null)
  const [invoices, setInvoices] = useState<Purchase[]>([])
  const [buying, setBuying] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    try {
      const [buyer, sales] = await Promise.all([
        getMember(memberId),
        listPurchases({ member_id: memberId, limit: 1000 }),
      ])
      setMember(buyer)
      setInvoices(sales)
    } catch (err) {
      setError(errorMessage(err, 'Cannot load the billing. Please try again.'))
    }
  }, [memberId])

  useEffect(() => {
    refresh()
  }, [refresh])

  if (error) return <p className="error-text">{error}</p>
  if (!member) return <SkeletonPage />

  const totalPaid = invoices.reduce((sum, p) => sum + p.price, 0)
  const hoursBought = invoices.reduce((sum, p) => sum + (p.hours ?? 0) + p.bonus_hours, 0)
  return (
    <div>
      <div className="page-header">
        <div className="flex items-center gap-3.5">
          <Avatar name={member.name} photoUrl={member.photo_url} size="lg" />
          <div>
            <h2>{member.name}</h2>
            <p className="page-subtitle">
              Billing · {member.member_code} ·{' '}
              <Link className="text-link" to="/members">
                All members
              </Link>
            </p>
          </div>
        </div>
        <button className="primary" onClick={() => setBuying(true)}>
          Buy hours
        </button>
      </div>

      <StatGrid>
        <StatTile label="Total paid" value={formatPrice(totalPaid)} />
        <StatTile
          label="Hours bought"
          value={invoices.some((p) => p.hours === null) ? 'Unlimited' : `${hoursBought}h`}
        />
        <StatTile label="Balance" value={formatBalance(member.minutes_left)} />
        <StatTile label="Last payment" value={invoices.length ? formatDate(invoices[0].purchased_at) : '—'} />
      </StatGrid>

      <h3 className="mt-7 mb-3">Invoices</h3>
      <FitTable>
          <thead>
            <tr>
              <th>Invoice</th>
              <th>Date</th>
              <th>Package</th>
              <th>Hours</th>
              <th>Paid by</th>
              <th>Amount</th>
            </tr>
          </thead>
          <tbody>
            {invoices.map((p) => (
              <tr key={p.id}>
                <td>
                  <Link className="text-link" to={`/invoices/${p.id}`}>
                    {p.invoice_no}
                  </Link>
                </td>
                <td>{formatDate(p.purchased_at)}</td>
                <td>{p.package}</td>
                <td>
                  {p.hours ?? 'Unlimited'}
                  {p.bonus_hours > 0 && ` + ${p.bonus_hours} bonus`}
                </td>
                <td>{p.payment_method ?? '—'}</td>
                <td>{formatPrice(p.price)}</td>
              </tr>
            ))}
            {invoices.length === 0 && (
              <tr>
                <td colSpan={6} className="empty-row">
                  No invoices yet.
                </td>
              </tr>
            )}
          </tbody>
        </FitTable>
      {buying && <BuyPackageModal member={member} onClose={() => setBuying(false)} onSaved={refresh} />}
    </div>
  )
}

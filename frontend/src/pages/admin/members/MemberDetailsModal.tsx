import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { listPurchases } from '../../../api/purchases'
import { listVisits } from '../../../api/visits'
import { CloseButton } from '../../../components/CloseButton'
import { FitTable } from '../../../components/FitTable'
import { StatusBadge } from '../../../components/StatusBadge'
import type { Member, Purchase, Visit } from '../../../types'
import { formatPrice } from '../../../utils/money'
import { formatBalance, formatDate, formatDateTime, formatMinutes } from '../../../utils/time'
import { SkeletonList } from '../../../components/Skeleton'

interface MemberDetailsModalProps {
  member: Member
  onClose: () => void
}

export function MemberDetailsModal({ member, onClose }: MemberDetailsModalProps) {
  const [purchases, setPurchases] = useState<Purchase[] | null>(null)
  const [visits, setVisits] = useState<Visit[] | null>(null)

  useEffect(() => {
    listPurchases({ member_id: member.id }).then(setPurchases)
    listVisits({ member_id: member.id, limit: 10 }).then(setVisits)
  }, [member.id])

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between gap-3">
          <h3 className="wrap-anywhere">{member.name}</h3>
          <CloseButton onClick={onClose} />
        </div>
        <div className="mb-5 flex flex-wrap gap-x-6 gap-y-4 [&_p]:mb-2.25 [&_strong]:font-medium [&_strong]:text-muted">
          {member.photo_url && (
            <img src={member.photo_url} alt={member.name} className="w-32.5 self-start rounded-lg" />
          )}
          <div className="min-w-0 flex-[1_1_220px] wrap-anywhere">
            <p>
              <strong>Code:</strong> {member.member_code}
            </p>
            <p>
              <strong>Email:</strong> {member.email || '—'}
            </p>
            <p>
              <strong>Phone:</strong> {member.phone || '—'}
            </p>
            <p>
              <strong>Last package:</strong> {member.membership_type}
            </p>
            <p>
              <strong>Hours:</strong> {formatBalance(member.minutes_left)}
            </p>
            <p>
              <strong>Branch:</strong> {member.branch}
            </p>
            <p>
              <strong>Trainer:</strong> {member.trainer_name || '—'}
            </p>
            <p>
              <strong>Join Date:</strong> {member.join_date}
            </p>
            <p>
              <strong>Status:</strong> <StatusBadge status={member.status} />
            </p>
            {member.remarks && (
              <p>
                <strong>Remarks:</strong> {member.remarks}
              </p>
            )}
          </div>
        </div>

        <h4 className="mt-5.5 mb-2.5">Recent Visits</h4>
        {!visits ? <SkeletonList rows={3} /> : <FitTable>
            <thead>
              <tr>
                <th>Check in</th>
                <th>Check out</th>
                <th>Time used</th>
              </tr>
            </thead>
            <tbody>
              {visits.map((v) => (
                <tr key={v.id}>
                  <td>{formatDateTime(v.checked_in_at)}</td>
                  <td>{v.checked_out_at ? formatDateTime(v.checked_out_at) : 'Still inside'}</td>
                  <td>{v.minutes_used === null ? '—' : formatMinutes(v.minutes_used)}</td>
                </tr>
              ))}
              {visits.length === 0 && (
                <tr>
                  <td colSpan={3} className="empty-row">
                    No visits yet.
                  </td>
                </tr>
              )}
            </tbody>
          </FitTable>}

        <div className="mt-5.5 mb-2.5 flex items-baseline justify-between">
          <h4>Invoices</h4>
          <Link className="text-link" to={`/members/${member.id}/billing`}>
            Open billing
          </Link>
        </div>
        {!purchases ? <SkeletonList rows={3} /> : <FitTable>
            <thead>
              <tr>
                <th>Invoice</th>
                <th>Date</th>
                <th>Package</th>
                <th>Paid</th>
              </tr>
            </thead>
            <tbody>
              {purchases.map((p) => (
                <tr key={p.id}>
                  <td>
                    <Link className="text-link" to={`/invoices/${p.id}`}>
                      {p.invoice_no}
                    </Link>
                  </td>
                  <td>{formatDate(p.purchased_at)}</td>
                  <td>
                    {p.package}
                    {p.bonus_hours > 0 && ` + ${p.bonus_hours} bonus hours`}
                  </td>
                  <td>{formatPrice(p.price)}</td>
                </tr>
              ))}
              {purchases.length === 0 && (
                <tr>
                  <td colSpan={4} className="empty-row">
                    No invoices yet.
                  </td>
                </tr>
              )}
            </tbody>
          </FitTable>}

      </div>
    </div>
  )
}

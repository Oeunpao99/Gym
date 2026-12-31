import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { getTrainer, getTrainerStudents } from '../../api/trainers'
import { errorMessage } from '../../api/visits'
import { Avatar } from '../../components/Avatar'
import { FitTable } from '../../components/FitTable'
import { SkeletonPage } from '../../components/Skeleton'
import { StatGrid, StatTile } from '../../components/StatTile'
import { StatusBadge } from '../../components/StatusBadge'
import type { Member, Trainer, TrainerStudents } from '../../types'
import { formatPrice } from '../../utils/money'
import { formatBalance, formatDate, formatMinutes } from '../../utils/time'
import { BuyPackageModal } from './members/BuyPackageModal'
import { MemberDetailsModal } from './members/MemberDetailsModal'

/** One trainer: their profile, their students, who has to pay, and the time trained together. */
export function TrainerPage() {
  const trainerId = Number(useParams().id)
  const navigate = useNavigate()
  const [trainer, setTrainer] = useState<Trainer | null>(null)
  const [data, setData] = useState<TrainerStudents | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [payment, setPayment] = useState('')
  const [details, setDetails] = useState<Member | null>(null)
  const [buying, setBuying] = useState<Member | null>(null)

  const refresh = useCallback(async () => {
    try {
      const [profile, students] = await Promise.all([getTrainer(trainerId), getTrainerStudents(trainerId)])
      setTrainer(profile)
      setData(students)
      setError(null)
    } catch (err) {
      setError(errorMessage(err, 'Cannot load this trainer. Please try again.'))
    }
  }, [trainerId])

  useEffect(() => {
    refresh()
  }, [refresh])

  if (error) return <p className="error-text">{error}</p>
  if (!trainer || !data) return <SkeletonPage />

  const words = search.trim().toLowerCase()
  const shown = data.students.filter(
    ({ member, payment_status }) =>
      (!payment || payment_status === payment) &&
      [member.name, member.member_code, member.phone ?? ''].some((v) => v.toLowerCase().includes(words)),
  )
  const mustPay = data.students.filter((s) => s.payment_status === 'Needs to pay').length

  return (
    <div>
      <div className="page-header">
        <div className="flex min-w-0 items-center gap-3.5">
          <Avatar name={trainer.name} photoUrl={trainer.photo_url} size="lg" />
          <div className="min-w-0">
            <h2>{trainer.name}</h2>
            <p className="page-subtitle flex flex-wrap gap-x-3 gap-y-1 wrap-anywhere">
              <StatusBadge status={trainer.status} />
              {trainer.specialty && <span>{trainer.specialty}</span>}
              {trainer.phone && (
                <a className="text-link" href={`tel:${trainer.phone.replace(/\s/g, '')}`}>
                  {trainer.phone}
                </a>
              )}
              {trainer.email && (
                <a className="text-link" href={`mailto:${trainer.email}`}>
                  {trainer.email}
                </a>
              )}
              {trainer.hire_date && <span>Since {formatDate(trainer.hire_date)}</span>}
              <Link className="text-link" to="/trainers">
                All trainers
              </Link>
            </p>
          </div>
        </div>
      </div>
      {trainer.notes && <p className="mb-5 wrap-anywhere text-muted">{trainer.notes}</p>}

      <StatGrid>
        <StatTile label="Students" value={data.students.length} />
        <StatTile label="Need to pay" value={mustPay} subtitle="No hours left" />
        <StatTile label="Trained this month" value={formatMinutes(data.minutes_this_month)} />
        <StatTile label="Trained in total" value={formatMinutes(data.minutes_total)} />
      </StatGrid>

      <h3 className="mt-7 mb-3">Students</h3>
      {data.students.length > 0 && (
        <div className="mb-3.5 flex flex-wrap gap-2.5">
          <input
            className="flex-[1_1_240px]"
            placeholder="Search name, code or phone"
            aria-label="Search students"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select aria-label="Payment" value={payment} onChange={(e) => setPayment(e.target.value)}>
            <option value="">All payments</option>
            {['Paid', 'Needs to pay', 'No payment yet', 'Free'].map((p) => (
              <option key={p}>{p}</option>
            ))}
          </select>
        </div>
      )}
      <FitTable>
        <thead>
          <tr>
            <th>Student</th>
            <th>Payment</th>
            <th>Time trained</th>
            <th>Hours left</th>
            <th className="optional">Last visit</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {shown.map((s) => (
            <tr key={s.member.id}>
              <td>
                <span className="person">
                  <Avatar name={s.member.name} photoUrl={s.member.photo_url} />
                  <span>
                    {s.member.name}
                    <small>{[s.member.member_code, s.member.phone].filter(Boolean).join(' · ')}</small>
                  </span>
                </span>
              </td>
              <td>
                <span className="person">
                  <span>
                    <StatusBadge status={s.payment_status} />
                    {s.last_paid_at && (
                      <small>
                        {formatPrice(s.total_paid)} · last {formatDate(s.last_paid_at)}
                      </small>
                    )}
                  </span>
                </span>
              </td>
              <td>
                <span className="person">
                  <span>
                    {formatMinutes(s.minutes_trained)}
                    <small>{s.visits === 1 ? '1 visit' : `${s.visits} visits`}</small>
                  </span>
                </span>
              </td>
              <td>{formatBalance(s.member.minutes_left)}</td>
              <td className="optional">{s.last_visit_at ? formatDate(s.last_visit_at) : '—'}</td>
              <td className="actions-cell">
                <button onClick={() => setDetails(s.member)}>Profile</button>
                <button onClick={() => navigate(`/members/${s.member.id}/billing`)}>Billing</button>
                <button onClick={() => setBuying(s.member)}>Buy hours</button>
              </td>
            </tr>
          ))}
          {shown.length === 0 && (
            <tr>
              <td colSpan={6} className="empty-row">
                {data.students.length
                  ? 'No student found.'
                  : 'No students yet. On the Members page, click Edit on a member and choose this trainer.'}
              </td>
            </tr>
          )}
        </tbody>
      </FitTable>

      {details && <MemberDetailsModal member={details} onClose={() => setDetails(null)} />}
      {buying && <BuyPackageModal member={buying} onClose={() => setBuying(null)} onSaved={refresh} />}
    </div>
  )
}

import { useEffect, useState } from 'react'
import { listEntities } from '../../../api/entities'
import { listMembers } from '../../../api/members'
import { buyPackage } from '../../../api/purchases'
import { errorMessage } from '../../../api/visits'
import { Avatar } from '../../../components/Avatar'
import { PaidNotice } from '../../../components/PaidNotice'
import { PaymentMethodField } from '../../../components/PaymentMethodField'
import type { Member, MembershipType, PaymentMethod, Promotion, Purchase } from '../../../types'
import { formatPrice } from '../../../utils/money'
import { formatBalance } from '../../../utils/time'

interface BuyPackageModalProps {
  /** Left out when the sale starts without a member; staff then search for one. */
  member?: Member
  onClose: () => void
  onSaved: (purchase: Purchase) => void
}

export function BuyPackageModal({ member: initialMember, onClose, onSaved }: BuyPackageModalProps) {
  const [member, setMember] = useState<Member | null>(initialMember ?? null)
  const [query, setQuery] = useState('')
  const [matches, setMatches] = useState<Member[]>([])
  const [packages, setPackages] = useState<MembershipType[]>([])
  const [promotions, setPromotions] = useState<Promotion[]>([])
  const [packageName, setPackageName] = useState('')
  const [promotionId, setPromotionId] = useState<number | ''>('')
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Cash')
  const [paid, setPaid] = useState<Purchase | null>(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    listEntities<MembershipType>('/api/membership-types')
      .then((rows) => setPackages(rows.sort((a, b) => a.price - b.price)))
      .catch(() => setError('Cannot load the packages. Please try again.'))
  }, [])

  useEffect(() => {
    if (!packageName) return
    setPromotionId('')
    listEntities<Promotion>('/api/promotions', { eligible: 1, membership_type: packageName }).then(setPromotions)
  }, [packageName])

  useEffect(() => {
    const search = query.trim()
    if (!search) {
      setMatches([])
      return
    }
    let stale = false
    const timer = setTimeout(() => {
      listMembers({ search, limit: 6 })
        .then((found) => !stale && setMatches(found))
        .catch(() => !stale && setError('Cannot reach the server. Please try again.'))
    }, 200)
    return () => {
      stale = true
      clearTimeout(timer)
    }
  }, [query])

  const chosen = packages.find((p) => p.name === packageName)
  const promo = promotions.find((p) => p.id === promotionId)
  const price = promo?.package_price ?? chosen?.price ?? 0
  const hours = (chosen?.hours ?? 0) + (promo?.extra_duration_value ?? 0)
  const newBalance = chosen?.hours == null ? null : (member?.minutes_left ?? 0) + hours * 60

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!member || !chosen) return
    setSaving(true)
    setError(null)
    try {
      const purchase = await buyPackage(
        member.id,
        chosen.name,
        promotionId === '' ? null : promotionId,
        price > 0 ? paymentMethod : null,
      )
      setPaid(purchase)
      onSaved(purchase)
    } catch (err) {
      setError(errorMessage(err, 'The sale did not save. Please try again.'))
      setSaving(false)
    }
  }

  if (paid) {
    return (
      <div className="modal-overlay" onClick={onClose}>
        <div className="modal" onClick={(e) => e.stopPropagation()}>
          <PaidNotice purchase={paid} onClose={onClose} />
        </div>
      </div>
    )
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <h3>Buy hours</h3>
        {member ? (
          <div className="mb-5 flex items-center justify-between gap-3">
            <span className="person">
              <Avatar name={member.name} photoUrl={member.photo_url} />
              <span>
                {member.name}
                <small>
                  {member.member_code} · {formatBalance(member.minutes_left)}
                </small>
              </span>
            </span>
            {!initialMember && <button onClick={() => setMember(null)}>Change</button>}
          </div>
        ) : (
          <>
            <label className="form-field">
              <span>Member</span>
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Member code, name or phone"
                autoComplete="off"
                autoFocus
              />
            </label>
            <ul className="mb-4">
              {matches.map((m) => (
                <li key={m.id}>
                  <button
                    className="w-full justify-between border-transparent px-2.5 py-1.75 text-left shadow-none"
                    onClick={() => setMember(m)}
                  >
                    <span className="person">
                      <Avatar name={m.name} photoUrl={m.photo_url} />
                      <span>
                        {m.name}
                        <small>{m.member_code}</small>
                      </span>
                    </span>
                    <span className="text-[12.5px] font-normal text-muted">{formatBalance(m.minutes_left)}</span>
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}

        {member && (
          <form onSubmit={handleSubmit}>
            <fieldset className="mb-4 flex flex-col gap-2">
              <legend className="mb-1.5 font-medium">Package</legend>
              {packages.map((p) => (
                <label
                  key={p.id}
                  className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-line px-3.5 py-3 has-checked:border-accent has-checked:bg-accent-soft has-focus-visible:outline-2 has-focus-visible:outline-accent"
                >
                  <input
                    type="radio"
                    name="package"
                    className="size-4 accent-accent"
                    checked={packageName === p.name}
                    onChange={() => setPackageName(p.name)}
                    required
                  />
                  <span className="font-medium">{p.name}</span>
                  <span className="ml-auto font-semibold tabular-nums">{formatPrice(p.price)}</span>
                </label>
              ))}
            </fieldset>
            {promotions.length > 0 && (
              <label className="form-field">
                <span>Promotion</span>
                <select
                  value={promotionId}
                  onChange={(e) => setPromotionId(e.target.value ? Number(e.target.value) : '')}
                >
                  <option value="">None</option>
                  {promotions.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.promotion_name}
                    </option>
                  ))}
                </select>
              </label>
            )}
            {price > 0 && <PaymentMethodField value={paymentMethod} onChange={setPaymentMethod} />}
            {chosen && (
              <p className="my-3.5 rounded-lg bg-frame px-3.75 py-3.25">
                Adds {chosen.hours === null ? 'unlimited hours' : `${hours} hours`}. New balance:{' '}
                <strong>{formatBalance(newBalance)}</strong>
              </p>
            )}
            {error && <p className="error-text">{error}</p>}
            <div className="modal-actions">
              <button type="button" onClick={onClose} disabled={saving}>
                Cancel
              </button>
              <button type="submit" className="primary" disabled={saving || !chosen}>
                {saving
                  ? 'Saving...'
                  : !chosen
                    ? 'Choose a package'
                    : price > 0
                      ? `Paid ${formatPrice(price)}, add hours`
                      : 'Add hours'}
              </button>
            </div>
          </form>
        )}
        {!member && error && <p className="error-text">{error}</p>}
      </div>
    </div>
  )
}

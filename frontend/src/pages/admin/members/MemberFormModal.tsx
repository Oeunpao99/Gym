import { useEffect, useState } from 'react'
import { createMember, updateMember } from '../../../api/members'
import { listEntities } from '../../../api/entities'
import { listPurchases } from '../../../api/purchases'
import { errorMessage } from '../../../api/visits'
import { PaidNotice } from '../../../components/PaidNotice'
import { PaymentMethodField } from '../../../components/PaymentMethodField'
import { PhotoField } from '../../../components/PhotoField'
import { initials } from '../../../utils/initials'
import { formatPrice } from '../../../utils/money'
import type { Branch, Lead, Member, MembershipType, PaymentMethod, Promotion, Purchase, Trainer } from '../../../types'

interface MemberFormModalProps {
  member: Member | null
  /** Fills in what the Telegram bot already asked. */
  lead?: Lead
  onClose: () => void
  onSaved: () => void
}

export function MemberFormModal({ member, lead, onClose, onSaved }: MemberFormModalProps) {
  const isEdit = Boolean(member)

  const [name, setName] = useState(member?.name ?? lead?.name ?? '')
  const [email, setEmail] = useState(member?.email ?? '')
  const [phone, setPhone] = useState(member?.phone ?? lead?.phone ?? '')
  const [membershipType, setMembershipType] = useState(lead?.package ?? '')
  const [joinDate, setJoinDate] = useState(member?.join_date ?? '')
  const [remarks, setRemarks] = useState(member?.remarks ?? '')
  const [branch, setBranch] = useState(member?.branch ?? '')
  const [promotionId, setPromotionId] = useState<number | ''>('')
  const [trainerId, setTrainerId] = useState<number | ''>(member?.trainer_id ?? '')
  const [photoUrl, setPhotoUrl] = useState(member?.photo_url ?? lead?.photo_url ?? '')
  const [membershipTypes, setMembershipTypes] = useState<MembershipType[]>([])
  const [branches, setBranches] = useState<Branch[]>([])
  const [promotions, setPromotions] = useState<Promotion[]>([])
  const [trainers, setTrainers] = useState<Trainer[]>([])
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Cash')
  const [paid, setPaid] = useState<Purchase | null>(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    listEntities<Branch>('/api/branches').then((rows) => {
      setBranches(rows)
      if (rows.length === 1) setBranch((current) => current || rows[0].name)
    })
    listEntities<Trainer>('/api/trainers').then(setTrainers)
    if (isEdit) return
    listEntities<MembershipType>('/api/membership-types').then((rows) =>
      setMembershipTypes(rows.sort((a, b) => a.price - b.price)),
    )
  }, [isEdit])

  useEffect(() => {
    if (!membershipType) return
    setPromotionId('')
    listEntities<Promotion>('/api/promotions', { eligible: 1, membership_type: membershipType }).then(setPromotions)
  }, [membershipType])

  // Only active trainers can be newly assigned; keep the current one visible even if inactive.
  const trainerOptions = trainers.filter((t) => t.status === 'Active' || t.id === member?.trainer_id)

  const chosen = membershipTypes.find((p) => p.name === membershipType)
  const price = promotions.find((p) => p.id === promotionId)?.package_price ?? chosen?.price ?? 0

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    setError(null)
    try {
      if (isEdit && member) {
        await updateMember(member.id, {
          name,
          email,
          phone,
          join_date: joinDate || null,
          remarks,
          photo_url: photoUrl,
          branch,
          trainer_id: trainerId === '' ? null : trainerId,
        })
      } else {
        const created = await createMember({
          name,
          email,
          phone,
          membership_type: membershipType,
          join_date: joinDate || undefined,
          remarks,
          photo_url: photoUrl,
          branch,
          promotion_id: promotionId === '' ? null : Number(promotionId),
          payment_method: price > 0 ? paymentMethod : null,
          lead_id: lead?.id,
          trainer_id: trainerId === '' ? null : trainerId,
        })
        onSaved()
        // The member is saved by now, so a failed lookup must not look like a failed save.
        const [invoice] = await listPurchases({ member_id: created.id }).catch(() => [])
        if (invoice) setPaid(invoice)
        else onClose()
        return
      }
      onSaved()
      onClose()
    } catch (err) {
      setError(errorMessage(err, 'The member did not save. Please try again.'))
    } finally {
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
        <h3>{isEdit ? 'Edit Member' : 'New Member'}</h3>
        <form onSubmit={handleSubmit}>
          <label className="form-field">
            <span>Name</span>
            <input value={name} onChange={(e) => setName(e.target.value)} required />
          </label>
          <label className="form-field">
            <span>Email</span>
            <input value={email} onChange={(e) => setEmail(e.target.value)} />
          </label>
          <label className="form-field">
            <span>Phone</span>
            <input value={phone} onChange={(e) => setPhone(e.target.value)} />
          </label>
          <label className="form-field">
            <span>Join Date</span>
            <input type="date" value={joinDate ?? ''} onChange={(e) => setJoinDate(e.target.value)} />
          </label>
          <label className="form-field">
            <span>Branch</span>
            <select value={branch ?? ''} onChange={(e) => setBranch(e.target.value)}>
              <option value="" disabled>
                Select...
              </option>
              {branches.map((b) => (
                <option key={b.id} value={b.name}>
                  {b.name}
                </option>
              ))}
            </select>
          </label>
          <label className="form-field">
            <span>Trainer</span>
            <select value={trainerId} onChange={(e) => setTrainerId(e.target.value ? Number(e.target.value) : '')}>
              <option value="">None</option>
              {trainerOptions.map((t) => (
                <option
                  key={t.id}
                  value={t.id}
                  data-initials={t.photo_url ? '' : initials(t.name)}
                  style={t.photo_url ? { '--photo': `url(${JSON.stringify(t.photo_url)})` } : undefined}
                >
                  {t.name}
                  {branches.length > 1 && t.branch ? ` (${t.branch})` : ''}
                  {t.status !== 'Active' ? ' - inactive' : ''}
                </option>
              ))}
            </select>
          </label>
          <label className="form-field">
            <span>Remarks</span>
            <textarea value={remarks ?? ''} onChange={(e) => setRemarks(e.target.value)} />
          </label>
          <PhotoField value={photoUrl ?? ''} onChange={setPhotoUrl} />
          {!isEdit && (
            <>
              <label className="form-field">
                <span>Package</span>
                <select value={membershipType} onChange={(e) => setMembershipType(e.target.value)} required>
                  <option value="" disabled>
                    Select...
                  </option>
                  {membershipTypes.map((mt) => (
                    <option key={mt.id} value={mt.name}>
                      {mt.name} · {formatPrice(mt.price)}
                    </option>
                  ))}
                </select>
              </label>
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
            </>
          )}
          {error && <p className="error-text">{error}</p>}
          <div className="modal-actions">
            <button type="button" onClick={onClose} disabled={saving}>
              Cancel
            </button>
            <button type="submit" className="primary" disabled={saving}>
              {saving ? 'Saving...' : isEdit || !chosen || price === 0 ? 'Save' : `Paid ${formatPrice(price)}, save`}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

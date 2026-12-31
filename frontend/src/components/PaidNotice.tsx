import { useNavigate } from 'react-router-dom'
import type { Purchase } from '../types'
import { formatPrice } from '../utils/money'

/** Shown after a sale is saved, while the member is still at the desk. */
export function PaidNotice({ purchase, onClose }: { purchase: Purchase; onClose: () => void }) {
  const navigate = useNavigate()
  return (
    <div role="status">
      <h3>{purchase.price > 0 ? 'Payment saved' : 'Package added'}</h3>
      <p>
        {purchase.member_name} has {purchase.package}
        {purchase.bonus_hours > 0 && ` + ${purchase.bonus_hours} bonus hours`}.
      </p>
      <p className="my-3.5 flex items-center justify-between rounded-lg bg-good-soft px-3.75 py-3.25 font-medium text-good">
        <span>Invoice {purchase.invoice_no}</span>
        <strong className="tabular-nums">{formatPrice(purchase.price)}</strong>
      </p>
      <div className="modal-actions">
        <button onClick={onClose}>Done</button>
        <button className="primary" onClick={() => navigate(`/invoices/${purchase.id}`)} autoFocus>
          Open invoice
        </button>
      </div>
    </div>
  )
}

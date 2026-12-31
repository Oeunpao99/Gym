import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { listPurchases } from '../../api/purchases'
import { errorMessage } from '../../api/visits'
import { InvoiceView } from '../../components/InvoiceView'
import { FitTable } from '../../components/FitTable'
import type { Purchase } from '../../types'
import { formatPrice } from '../../utils/money'
import { formatDate } from '../../utils/time'
import { BuyPackageModal } from './members/BuyPackageModal'
import { SkeletonTable } from '../../components/Skeleton'

/** Sales on the left, the chosen invoice on the right. Narrow screens show one of the two. */
export function SalesPage() {
  const [purchases, setPurchases] = useState<Purchase[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [selling, setSelling] = useState(false)
  const [params, setParams] = useSearchParams()

  function refresh() {
    listPurchases()
      .then((rows) => {
        setPurchases(rows)
        setError(null)
      })
      .catch((err) => setError(errorMessage(err, 'Cannot load the sales. Please try again.')))
      .finally(() => setLoading(false))
  }

  useEffect(refresh, [])

  const words = search.trim().toLowerCase()
  const shown = purchases.filter((p) =>
    [p.invoice_no, p.member_name, p.member_code, p.package].some((value) => value.toLowerCase().includes(words)),
  )
  const chosenId = Number(params.get('invoice')) || null
  const previewId = chosenId ?? purchases[0]?.id

  return (
    <div className="grid grid-cols-[minmax(0,1fr)_clamp(480px,38vw,600px)] items-start gap-7 max-xl:grid-cols-1 print:block">
      <section className={`print:hidden ${chosenId ? 'max-xl:hidden' : ''}`}>
        <div className="page-header">
          <div>
            <h2>Sales</h2>
            <p className="page-subtitle">Packages paid for, newest first.</p>
          </div>
          <button className="primary" onClick={() => setSelling(true)}>
            New sale
          </button>
        </div>
        {error && <p className="error-text">{error}</p>}
        {loading ? (
          <SkeletonTable />
        ) : (
          <>
            <input
              className="mb-3.5 w-full"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search invoice, member or package"
              aria-label="Search sales"
            />
            <FitTable>
                <thead>
                  <tr>
                    <th>Invoice</th>
                    <th>Member</th>
                    <th>Package</th>
                    <th className="text-right!">Paid</th>
                  </tr>
                </thead>
                <tbody>
                  {shown.map((p) => (
                    <tr
                      key={p.id}
                      className={`cursor-pointer ${p.id === previewId ? 'xl:[&>td]:bg-accent-soft!' : ''}`}
                      onClick={() => setParams({ invoice: String(p.id) })}
                    >
                      <td>
                        <span className="person">
                          <span>
                            <Link
                              className="text-link"
                              to={`/sales?invoice=${p.id}`}
                              onClick={(e) => e.stopPropagation()}
                              aria-current={p.id === previewId ? 'true' : undefined}
                            >
                              {p.invoice_no}
                            </Link>
                            <small>{formatDate(p.purchased_at)}</small>
                          </span>
                        </span>
                      </td>
                      <td>
                        <span className="person">
                          <span>
                            {p.member_name}
                            <small>{p.member_code}</small>
                          </span>
                        </span>
                      </td>
                      <td>
                        <span className="person">
                          <span>
                            {p.package}
                            {p.bonus_hours > 0 && <small>+ {p.bonus_hours} bonus hours</small>}
                          </span>
                        </span>
                      </td>
                      <td className="text-right!">
                        <span className="person">
                          <span>
                            {formatPrice(p.price)}
                            <small>{p.payment_method}</small>
                          </span>
                        </span>
                      </td>
                    </tr>
                  ))}
                  {shown.length === 0 && (
                    <tr>
                      <td colSpan={4} className="empty-row">
                        {purchases.length === 0 ? 'No sales yet.' : 'No sales match.'}
                      </td>
                    </tr>
                  )}
                </tbody>
              </FitTable>
          </>
        )}
      </section>

      {previewId && (
        <section
          aria-label="Invoice preview"
          className={`xl:sticky xl:top-22 xl:max-h-[calc(100dvh-108px)] xl:overflow-y-auto print:static! print:max-h-none! print:overflow-visible! ${
            chosenId ? '' : 'max-xl:hidden print:block!'
          }`}
        >
          <button className="mb-4 xl:hidden print:hidden" onClick={() => setParams({})}>
            Back to sales
          </button>
          <InvoiceView id={previewId} />
        </section>
      )}

      {selling && (
        <BuyPackageModal
          onClose={() => setSelling(false)}
          onSaved={(purchase) => {
            refresh()
            setParams({ invoice: String(purchase.id) })
          }}
        />
      )}
    </div>
  )
}

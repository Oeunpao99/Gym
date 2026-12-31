import { useParams } from 'react-router-dom'
import { InvoiceView } from '../../components/InvoiceView'

export function InvoicePage() {
  const { id } = useParams()
  return (
    <div className="mx-auto max-w-200 print:max-w-none">
      <InvoiceView id={Number(id)} />
    </div>
  )
}

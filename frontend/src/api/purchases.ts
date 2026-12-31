import { apiClient } from './client'
import type { PaymentMethod, Purchase } from '../types'

export function listPurchases(params: { member_id?: number; limit?: number } = {}) {
  return apiClient.get<Purchase[]>('/api/purchases', { params }).then((r) => r.data)
}

export function getPurchase(id: number) {
  return apiClient.get<Purchase>(`/api/purchases/${id}`).then((r) => r.data)
}

/** Records the payment and adds the hours to the member at once. */
export function buyPackage(
  memberId: number,
  packageName: string,
  promotionId: number | null,
  paymentMethod: PaymentMethod | null,
) {
  return apiClient
    .post<Purchase>('/api/purchases', {
      member_id: memberId,
      package: packageName,
      promotion_id: promotionId,
      payment_method: paymentMethod,
    })
    .then((r) => r.data)
}

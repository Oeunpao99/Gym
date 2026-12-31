import { isAxiosError } from 'axios'
import { apiClient } from './client'
import type { Visit, VisitLookup } from '../types'

export function lookupVisit(code: string) {
  return apiClient.get<VisitLookup>('/api/visits/lookup', { params: { code } }).then((r) => r.data)
}

export function listVisits(params: { active?: boolean; member_id?: number; limit?: number } = {}) {
  return apiClient.get<Visit[]>('/api/visits', { params }).then((r) => r.data)
}

export function checkIn(memberId: number, branch: string) {
  return apiClient.post<Visit>('/api/visits/check-in', { member_id: memberId, branch }).then((r) => r.data)
}

/** `leftAt` is only given when the member left earlier than now. */
export function checkOut(visitId: number, leftAt?: Date) {
  return apiClient
    .post<Visit>(`/api/visits/${visitId}/check-out`, { checked_out_at: leftAt?.toISOString() ?? null })
    .then((r) => r.data)
}

/** The server's own explanation when it gave one, otherwise the fallback. */
export function errorMessage(err: unknown, fallback: string): string {
  const detail = isAxiosError(err) ? err.response?.data?.detail : undefined
  return typeof detail === 'string' ? detail : fallback
}

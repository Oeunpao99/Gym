import { apiClient } from './client'
import type { Member, PaymentMethod } from '../types'

export interface MemberFilters {
  branch?: string
  status?: string
  membership_type?: string
  search?: string
  limit?: number
}

export function listMembers(filters: MemberFilters = {}) {
  return apiClient.get<Member[]>('/api/members', { params: filters }).then((r) => r.data)
}

export function getMember(id: number) {
  return apiClient.get<Member>(`/api/members/${id}`).then((r) => r.data)
}

export interface MemberCreatePayload {
  name: string
  email?: string
  phone?: string
  membership_type: string
  join_date?: string | null
  remarks?: string
  photo_url?: string
  member_code?: string
  branch?: string
  promotion_id?: number | null
  payment_method?: PaymentMethod | null
  trainer_id?: number | null
  /** Links the new member to the lead they came from. */
  lead_id?: number
}

export function createMember(payload: MemberCreatePayload) {
  return apiClient.post<Member>('/api/members', payload).then((r) => r.data)
}

export function updateMember(id: number, payload: Partial<MemberCreatePayload>) {
  return apiClient.put<Member>(`/api/members/${id}`, payload).then((r) => r.data)
}

export function deleteMember(id: number) {
  return apiClient.delete(`/api/members/${id}`).then((r) => r.data)
}

import { apiClient } from './client'
import type { BotStatus, Lead, LeadDetail, LeadMessage } from '../types'

export function listLeads() {
  return apiClient.get<Lead[]>('/api/leads').then((r) => r.data)
}

export function getLead(id: number) {
  return apiClient.get<LeadDetail>(`/api/leads/${id}`).then((r) => r.data)
}

export function getBotStatus() {
  return apiClient.get<BotStatus>('/api/leads/bot').then((r) => r.data)
}

/** Points the bot at this site, so that it answers without a computer running. */
export function connectBot() {
  return apiClient.post<BotStatus>('/api/leads/bot/connect').then((r) => r.data)
}

export function updateLead(id: number, changes: { stage?: 'New' | 'Contacted' | 'Lost'; notes?: string }) {
  return apiClient.patch<Lead>(`/api/leads/${id}`, changes).then((r) => r.data)
}

/** Sends a message to the lead's Telegram. */
export function replyToLead(id: number, text: string) {
  return apiClient.post<LeadMessage>(`/api/leads/${id}/messages`, { text }).then((r) => r.data)
}

export function deleteLead(id: number) {
  return apiClient.delete(`/api/leads/${id}`).then((r) => r.data)
}

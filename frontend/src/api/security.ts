import { apiClient } from './client'
import type { DeviceSession } from '../types'

/** Sent on window when the alert changes a device, so that an open device list reloads. */
export const DEVICES_CHANGED = 'gym-devices-changed'

export function listSessions() {
  return apiClient.get<DeviceSession[]>('/api/security/sessions').then((r) => r.data)
}

/** New devices that nobody has confirmed yet. */
export function listDeviceAlerts() {
  return apiClient.get<DeviceSession[]>('/api/security/alerts').then((r) => r.data)
}

export function endSession(id: string) {
  return apiClient.post(`/api/security/sessions/${id}/end`)
}

export function endOtherSessions() {
  return apiClient.post<{ ended: number }>('/api/security/sessions/end-others').then((r) => r.data.ended)
}

export function confirmSession(id: string) {
  return apiClient.post(`/api/security/sessions/${id}/confirm`)
}

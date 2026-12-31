import { apiClient } from './client'
import type { User } from '../types'

export interface LoginResult {
  access_token: string
  token_type: string
  user: User
}

const DEVICE_KEY = 'gym_device'

/** A random name this browser keeps, so that signing in here again is not reported as a new device. */
function deviceId(): string {
  let id = localStorage.getItem(DEVICE_KEY)
  if (!id) {
    id = Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('')
    localStorage.setItem(DEVICE_KEY, id)
  }
  return id
}

export function login(username: string, password: string) {
  return apiClient
    .post<LoginResult>('/api/auth/login', { username, password, device_id: deviceId() })
    .then((r) => r.data)
}

/** Takes the token, because the app has already forgotten it by the time this is sent. */
export function logout(token: string) {
  return apiClient.post('/api/auth/logout', null, { headers: { Authorization: `Bearer ${token}` } })
}

export function changePassword(currentPassword: string, newPassword: string) {
  return apiClient.post('/api/auth/change-password', {
    current_password: currentPassword,
    new_password: newPassword,
  })
}

import { useCallback, useEffect, useState } from 'react'
import { DEVICES_CHANGED, confirmSession, endSession, listDeviceAlerts } from '../api/security'
import { errorMessage } from '../api/visits'
import type { DeviceSession } from '../types'
import { formatDateTime } from '../utils/time'

const REFRESH_MS = 30_000

/** Shown on every page when someone signs in on a device that was not used before. */
export function NewDeviceAlert({ onChangePassword }: { onChangePassword: () => void }) {
  const [alerts, setAlerts] = useState<DeviceSession[]>([])
  const [busy, setBusy] = useState(false)
  const [removed, setRemoved] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const refresh = useCallback(() => {
    listDeviceAlerts()
      .then(setAlerts)
      .catch(() => {})
  }, [])

  useEffect(() => {
    refresh()
    const timer = setInterval(refresh, REFRESH_MS)
    return () => clearInterval(timer)
  }, [refresh])

  async function answer(device: DeviceSession, known: boolean) {
    setBusy(true)
    setError(null)
    try {
      await (known ? confirmSession(device.id) : endSession(device.id))
      setAlerts((rows) => rows.filter((row) => row.id !== device.id))
      window.dispatchEvent(new Event(DEVICES_CHANGED))
      if (!known) setRemoved(device.device_name)
    } catch (err) {
      setError(errorMessage(err, 'That did not save. Please try again.'))
    } finally {
      setBusy(false)
    }
  }

  if (alerts.length === 0 && !removed) return null
  return (
    <div className="mb-5 flex flex-col gap-2 print:hidden" role="alert">
      {removed && (
        <div className="flex flex-wrap items-center gap-3 rounded-xl bg-bad-soft px-4 py-3">
          <p className="min-w-0 flex-1 basis-60">
            <strong className="font-semibold">{removed} was signed out.</strong> Change your password now, or they can
            sign in again.
          </p>
          <button
            className="primary"
            onClick={() => {
              setRemoved(null)
              onChangePassword()
            }}
          >
            Change password
          </button>
          <button onClick={() => setRemoved(null)}>Close</button>
        </div>
      )}
      {alerts.map((device) => (
        <div key={device.id} className="flex flex-wrap items-center gap-3 rounded-xl bg-bad-soft px-4 py-3">
          <p className="min-w-0 flex-1 basis-60">
            <strong className="font-semibold">New device signed in: {device.device_name}</strong>
            <span className="block text-muted">
              {[device.user_name, device.location, device.ip, formatDateTime(device.created_at)]
                .filter(Boolean)
                .join(' · ')}
            </span>
          </p>
          <button onClick={() => answer(device, true)} disabled={busy}>
            I know this device
          </button>
          <button className="destructive" onClick={() => answer(device, false)} disabled={busy}>
            {device.active ? 'Sign it out' : 'Not me'}
          </button>
        </div>
      ))}
      {error && <p className="error-text my-0">{error}</p>}
    </div>
  )
}

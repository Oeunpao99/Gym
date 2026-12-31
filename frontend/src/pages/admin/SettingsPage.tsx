import { useCallback, useEffect, useState } from 'react'
import { endOtherSessions, endSession, listSessions } from '../../api/security'
import { errorMessage } from '../../api/visits'
import { useAuth } from '../../auth/AuthContext'
import { ChangePasswordModal } from '../../components/ChangePasswordModal'
import { FitTable } from '../../components/FitTable'
import { SkeletonPage } from '../../components/Skeleton'
import type { DeviceSession } from '../../types'
import { formatDateTime } from '../../utils/time'

const REFRESH_MS = 15_000

function place(device: DeviceSession) {
  return [device.location, device.ip].filter(Boolean).join(' · ') || 'Unknown place'
}

export function SettingsPage() {
  const { user } = useAuth()
  const [devices, setDevices] = useState<DeviceSession[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [changingPassword, setChangingPassword] = useState(false)

  const refresh = useCallback(async () => {
    try {
      setDevices(await listSessions())
      setError(null)
    } catch (err) {
      setError(errorMessage(err, 'Cannot load the devices. Trying again...'))
    }
  }, [])

  useEffect(() => {
    refresh()
    const timer = setInterval(refresh, REFRESH_MS)
    return () => clearInterval(timer)
  }, [refresh])

  async function run(action: () => Promise<unknown>) {
    setBusy(true)
    try {
      await action()
      await refresh()
    } catch (err) {
      setError(errorMessage(err, 'That did not work. Please try again.'))
    } finally {
      setBusy(false)
    }
  }

  if (!devices) return error ? <p className="error-text">{error}</p> : <SkeletonPage />

  const active = devices.filter((d) => d.active)
  const history = [...devices].sort((a, b) => b.created_at.localeCompare(a.created_at))

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Settings</h2>
          <p className="page-subtitle">Your password, and the devices that are signed in.</p>
        </div>
      </div>
      {error && <p className="error-text">{error}</p>}

      <section className="panel mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3>Password</h3>
          <p className="mt-1.5 text-muted">Changing it signs out your other devices.</p>
        </div>
        <button onClick={() => setChangingPassword(true)}>Change password</button>
      </section>

      <section className="panel mb-7">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3>
            Signed in now <span className="count">{active.length}</span>
          </h3>
          {active.some((d) => !d.current) && (
            <button onClick={() => run(endOtherSessions)} disabled={busy}>
              Sign out all other devices
            </button>
          )}
        </div>
        <ul className="mt-2.5">
          {active.map((d) => (
            <li key={d.id} className="flex items-center gap-3 border-b border-line py-2.5 last:border-b-0">
              <span className="min-w-0 flex-1">
                <strong className="font-semibold">{d.device_name}</strong>
                <small className="block text-muted">
                  {d.user_name} · {place(d)} · last active {formatDateTime(d.last_seen_at)}
                </small>
              </span>
              {d.current ? (
                <span className="font-medium text-good">This device</span>
              ) : (
                <button onClick={() => run(() => endSession(d.id))} disabled={busy}>
                  Sign out
                </button>
              )}
            </li>
          ))}
        </ul>
      </section>

      <h3 className="mb-3">Recent sign-ins</h3>
      <FitTable>
        <thead>
          <tr>
            <th>Device</th>
            <th>User</th>
            <th>Place</th>
            <th>Signed in</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          {history.map((d) => (
            <tr key={d.id}>
              <td>
                {d.device_name}
                {d.new_device && <span className="ml-2 font-medium text-bad">New device</span>}
              </td>
              <td>{d.user_name}</td>
              <td>{place(d)}</td>
              <td>{formatDateTime(d.created_at)}</td>
              <td>{d.active ? 'Signed in' : 'Signed out'}</td>
            </tr>
          ))}
        </tbody>
      </FitTable>

      {changingPassword && user && (
        <ChangePasswordModal
          username={user.username}
          onClose={() => {
            setChangingPassword(false)
            refresh()
          }}
        />
      )}
    </div>
  )
}

import { useCallback, useEffect, useState } from 'react'
import { DEVICES_CHANGED, endOtherSessions, endSession, listSessions } from '../../api/security'
import { errorMessage } from '../../api/visits'
import { useAuth } from '../../auth/AuthContext'
import { ChangePasswordModal } from '../../components/ChangePasswordModal'
import { FitTable } from '../../components/FitTable'
import { IconKey, IconMonitor, IconPhone } from '../../components/icons'
import { SkeletonPage } from '../../components/Skeleton'
import type { DeviceSession } from '../../types'
import { formatDateTime } from '../../utils/time'

const REFRESH_MS = 15_000

// "Last active" is saved every two minutes, so this leaves a little room.
const ACTIVE_NOW_MS = 4 * 60_000

function isActiveNow(device: DeviceSession) {
  return device.current || Date.now() - new Date(device.last_seen_at).getTime() < ACTIVE_NOW_MS
}

function DeviceCell({ device, children }: { device: DeviceSession; children?: React.ReactNode }) {
  const Icon = /iPhone|iPad|Android/.test(device.device_name) ? IconPhone : IconMonitor
  return (
    <span className="person">
      <span className="text-muted">
        <Icon size={20} />
      </span>
      <span>
        {device.device_name}
        {children}
      </span>
    </span>
  )
}

function PlaceCell({ device }: { device: DeviceSession }) {
  return (
    <span className="person font-normal">
      <span>
        {device.location ?? 'Unknown'}
        {device.ip && <small>{device.ip}</small>}
      </span>
    </span>
  )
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
    window.addEventListener(DEVICES_CHANGED, refresh)
    return () => {
      clearInterval(timer)
      window.removeEventListener(DEVICES_CHANGED, refresh)
    }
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
          <h2>Security</h2>
          <p className="page-subtitle">Your password and the devices signed in to the system.</p>
        </div>
      </div>
      {error && <p className="error-text">{error}</p>}

      <section className="panel mb-7 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3>Password</h3>
          <p className="mt-1.5 text-muted">Changing it signs out your other devices.</p>
        </div>
        <button onClick={() => setChangingPassword(true)}>
          <IconKey size={16} />
          Change password
        </button>
      </section>

      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3>
            Active sessions <span className="count">{active.length}</span>
          </h3>
          <p className="mt-1.5 text-muted">
            {active.length > 1 ? 'Devices signed in right now.' : 'No other devices are signed in.'}
          </p>
        </div>
        {active.some((d) => !d.current) && (
          <button className="danger" onClick={() => run(endOtherSessions)} disabled={busy}>
            Sign out all other devices
          </button>
        )}
      </div>
      <FitTable>
        <thead>
          <tr>
            <th>Device</th>
            <th>User</th>
            <th>Location</th>
            <th>Signed in</th>
            <th>Last active</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {active.map((d) => (
            <tr key={d.id}>
              <td>
                <DeviceCell device={d}>
                  {d.current && <span className="block text-[12px] text-good">This device</span>}
                </DeviceCell>
              </td>
              <td>{d.user_name}</td>
              <td>
                <PlaceCell device={d} />
              </td>
              <td>{formatDateTime(d.created_at)}</td>
              <td>
                {isActiveNow(d) ? (
                  <span className="font-medium text-good">Active now</span>
                ) : (
                  formatDateTime(d.last_seen_at)
                )}
              </td>
              <td className="actions-cell">
                {!d.current && (
                  <button onClick={() => run(() => endSession(d.id))} disabled={busy}>
                    Sign out
                  </button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </FitTable>

      <h3 className="mb-3">Recent sign-ins</h3>
      <FitTable>
        <thead>
          <tr>
            <th>Device</th>
            <th>User</th>
            <th>Location</th>
            <th>Signed in</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          {history.map((d) => (
            <tr key={d.id}>
              <td>
                <DeviceCell device={d}>
                  {d.new_device && <span className="block text-[12px] text-bad">New device</span>}
                </DeviceCell>
              </td>
              <td>{d.user_name}</td>
              <td>
                <PlaceCell device={d} />
              </td>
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

import { useCallback, useEffect, useRef, useState } from 'react'
import { DEVICES_CHANGED, confirmSession, endSession, listDeviceAlerts } from '../api/security'
import { errorMessage } from '../api/visits'
import type { DeviceSession } from '../types'
import { formatDateTime } from '../utils/time'
import { IconShield } from './icons'

const REFRESH_MS = 30_000

interface NewDeviceAlertProps {
  /** Waits while the password window is open, so that the two never cover each other. */
  paused: boolean
  onChangePassword: () => void
}

/** Pops up on every page when someone signs in on a device that was not used before. */
export function NewDeviceAlert({ paused, onChangePassword }: NewDeviceAlertProps) {
  const [alerts, setAlerts] = useState<DeviceSession[]>([])
  // Closed without an answer: these come back the next time the app is opened.
  const [later, setLater] = useState<string[]>([])
  const [removed, setRemoved] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const dialogRef = useRef<HTMLDialogElement>(null)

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

  const device = alerts.find((row) => !later.includes(row.id))
  const open = !paused && (removed !== null || device !== undefined)

  useEffect(() => {
    if (!open) return
    dialogRef.current?.showModal()
    // Not on a button: a barcode scanner ends with Enter, which would press it.
    dialogRef.current?.focus()
  }, [open])

  async function answer(target: DeviceSession, known: boolean) {
    setBusy(true)
    setError(null)
    try {
      await (known ? confirmSession(target.id) : endSession(target.id))
      setAlerts((rows) => rows.filter((row) => row.id !== target.id))
      window.dispatchEvent(new Event(DEVICES_CHANGED))
      if (!known) setRemoved(target.device_name)
    } catch (err) {
      setError(errorMessage(err, 'That did not save. Please try again.'))
    } finally {
      setBusy(false)
    }
  }

  function close() {
    if (busy) return
    setError(null)
    if (removed) setRemoved(null)
    else if (device) setLater((ids) => [...ids, device.id])
  }

  if (!open) return null
  const details = device && [
    ['Device', device.device_name],
    ['User', device.user_name],
    ['Location', device.location ?? 'Unknown'],
    ['IP address', device.ip ?? 'Unknown'],
    ['Signed in', formatDateTime(device.created_at)],
  ]
  return (
    <dialog
      ref={dialogRef}
      tabIndex={-1}
      className="m-auto w-[min(420px,calc(100%-32px))] animate-dialog rounded-xl border border-line bg-surface p-6 text-ink shadow-drawer outline-none backdrop:bg-ink/40"
      aria-labelledby="device-title"
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
    >
      <span className="mb-3.5 flex size-11 items-center justify-center rounded-xl bg-bad-soft text-bad">
        <IconShield size={22} />
      </span>
      {removed ? (
        <>
          <h3 id="device-title" className="text-[18px]">
            {removed} was signed out
          </h3>
          <p className="mt-2 text-muted">Change your password now, or they can sign in again.</p>
          <div className="modal-actions">
            <button onClick={close}>Not now</button>
            <button
              className="primary"
              onClick={() => {
                setRemoved(null)
                onChangePassword()
              }}
            >
              Change password
            </button>
          </div>
        </>
      ) : (
        device && (
          <>
            <h3 id="device-title" className="text-[18px]">
              New device signed in
            </h3>
            <p className="mt-2 text-muted">Was this you or someone on your team?</p>
            <dl className="mt-4 rounded-lg border border-line px-3.5 py-1">
              {details?.map(([label, value]) => (
                <div key={label} className="flex justify-between gap-4 border-b border-line py-2 last:border-b-0">
                  <dt className="text-muted">{label}</dt>
                  <dd className="text-right font-medium wrap-anywhere">{value}</dd>
                </div>
              ))}
            </dl>
            {error && (
              <p className="error-text mb-0" role="alert">
                {error}
              </p>
            )}
            <div className="modal-actions">
              <button className="destructive" onClick={() => answer(device, false)} disabled={busy}>
                {device.active ? 'No, sign it out' : 'No, not us'}
              </button>
              <button className="primary" onClick={() => answer(device, true)} disabled={busy}>
                Yes, I know it
              </button>
            </div>
            <button className="ghost mt-2 w-full" onClick={close} disabled={busy}>
              Decide later
            </button>
          </>
        )
      )}
    </dialog>
  )
}

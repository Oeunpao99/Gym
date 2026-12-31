import { useState } from 'react'
import { changePassword } from '../api/auth'
import { errorMessage } from '../api/visits'
import { CloseButton } from './CloseButton'

const MIN_LENGTH = 8

export function ChangePasswordModal({ username, onClose }: { username: string; onClose: () => void }) {
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [repeat, setRepeat] = useState('')
  const [visible, setVisible] = useState(false)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (next !== repeat) {
      setError('The two new passwords are not the same.')
      return
    }
    setSaving(true)
    setError(null)
    try {
      await changePassword(current, next)
      setSaved(true)
    } catch (err) {
      setError(errorMessage(err, 'The password was not changed. Please try again.'))
    } finally {
      setSaving(false)
    }
  }

  const type = visible ? 'text' : 'password'
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-label="Change password"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <h3>{saved ? 'Password changed' : 'Change password'}</h3>
          <CloseButton onClick={onClose} />
        </div>
        {saved ? (
          <div role="status">
            <p>Use the new password the next time you sign in. Your other devices have been signed out.</p>
            <div className="modal-actions">
              <button className="primary" onClick={onClose} autoFocus>
                Done
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit}>
            {/* Tells password managers which account this is. */}
            <input type="text" value={username} autoComplete="username" readOnly hidden />
            <label className="form-field">
              <span>Current password</span>
              <input
                type={type}
                value={current}
                onChange={(e) => setCurrent(e.target.value)}
                autoComplete="current-password"
                required
                autoFocus
              />
            </label>
            <label className="form-field">
              <span>New password (at least {MIN_LENGTH} characters)</span>
              <input
                type={type}
                value={next}
                onChange={(e) => setNext(e.target.value)}
                autoComplete="new-password"
                minLength={MIN_LENGTH}
                required
              />
            </label>
            <label className="form-field">
              <span>New password again</span>
              <input
                type={type}
                value={repeat}
                onChange={(e) => setRepeat(e.target.value)}
                autoComplete="new-password"
                required
              />
            </label>
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={visible} onChange={(e) => setVisible(e.target.checked)} />
              Show passwords
            </label>
            {error && (
              <p className="error-text" role="alert">
                {error}
              </p>
            )}
            <div className="modal-actions">
              <button type="button" onClick={onClose} disabled={saving}>
                Cancel
              </button>
              <button type="submit" className="primary" disabled={saving}>
                {saving ? 'Saving...' : 'Change password'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}

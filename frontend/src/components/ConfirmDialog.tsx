import { useEffect, useRef, useState } from 'react'
import { errorMessage } from '../api/visits'

interface ConfirmDialogProps {
  title: string
  message?: string
  confirmLabel?: string
  /** The window stays open and shows the problem if this fails. */
  onConfirm: () => Promise<void>
  onClose: () => void
}

/** Asks before something that cannot be undone. */
export function ConfirmDialog({ title, message, confirmLabel = 'Delete', onConfirm, onClose }: ConfirmDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const [working, setWorking] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    dialogRef.current?.showModal()
  }, [])

  async function handleConfirm() {
    setWorking(true)
    setError(null)
    try {
      await onConfirm()
      onClose()
    } catch (err) {
      setError(errorMessage(err, 'That did not work. Please try again.'))
      setWorking(false)
    }
  }

  return (
    <dialog
      ref={dialogRef}
      className="m-auto w-[min(400px,calc(100%-32px))] animate-dialog rounded-xl border border-line bg-surface p-6 text-ink shadow-drawer backdrop:bg-ink/40"
      aria-labelledby="confirm-title"
      onCancel={(e) => {
        e.preventDefault()
        if (!working) onClose()
      }}
      onClick={(e) => {
        // The dialog itself is only hit outside its content, on the backdrop or the padding.
        const box = e.currentTarget.getBoundingClientRect()
        const outside =
          e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom
        if (e.target === e.currentTarget && outside && !working) onClose()
      }}
    >
      <h3 id="confirm-title" className="text-[18px] wrap-anywhere">
        {title}
      </h3>
      <p className="mt-2 text-muted">{message ?? 'This cannot be undone.'}</p>
      {error && (
        <p className="error-text mb-0" role="alert">
          {error}
        </p>
      )}
      <div className="modal-actions">
        <button onClick={onClose} disabled={working} autoFocus>
          Cancel
        </button>
        <button className="destructive" onClick={handleConfirm} disabled={working}>
          {working ? 'Deleting...' : confirmLabel}
        </button>
      </div>
    </dialog>
  )
}

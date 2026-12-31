import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import type { User } from '../types'
import { Avatar } from './Avatar'
import { IconChevronDown, IconKey, IconLogout, IconShield } from './icons'

const ITEM =
  'flex w-full items-center justify-start gap-3 rounded-lg border-transparent px-2.5 py-2.25 text-[13.5px] font-medium text-ink shadow-none hover:bg-tint'

interface ProfileMenuProps {
  user: User
  onChangePassword: () => void
  onSignOut: () => void
}

/** The signed-in person at the top right, with everything about their account. */
export function ProfileMenu({ user, onChangePassword, onSignOut }: ProfileMenuProps) {
  const [open, setOpen] = useState(false)
  const boxRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!open) return
    function closeOutside(e: PointerEvent) {
      if (!boxRef.current?.contains(e.target as Node)) setOpen(false)
    }
    function closeOnEscape(e: KeyboardEvent) {
      if (e.key !== 'Escape') return
      setOpen(false)
      buttonRef.current?.focus()
    }
    document.addEventListener('pointerdown', closeOutside)
    document.addEventListener('keydown', closeOnEscape)
    return () => {
      document.removeEventListener('pointerdown', closeOutside)
      document.removeEventListener('keydown', closeOnEscape)
    }
  }, [open])

  return (
    <div className="relative" ref={boxRef}>
      <button
        ref={buttonRef}
        className="ghost gap-2.5 px-2 py-1.25"
        onClick={() => setOpen((was) => !was)}
        aria-expanded={open}
        aria-label={`Account: ${user.name}`}
      >
        <Avatar name={user.name} />
        <span className="max-w-40 text-left leading-[1.3] max-desk:hidden">
          <strong className="block truncate text-[13px] font-semibold text-ink">{user.name}</strong>
          <span className="block truncate text-[12px] font-normal text-muted">{user.role}</span>
        </span>
        <span className={`transition-transform max-desk:hidden ${open ? 'rotate-180' : ''}`}>
          <IconChevronDown size={15} />
        </span>
      </button>
      {open && (
        <div className="absolute top-[calc(100%+8px)] right-0 z-40 w-68 rounded-xl border border-line bg-surface p-1.5 shadow-popover">
          <div className="mb-1.5 flex items-center gap-3 border-b border-line px-2.5 pt-2 pb-3">
            <Avatar name={user.name} />
            <span className="min-w-0 leading-[1.4]">
              <strong className="block truncate font-semibold">{user.name}</strong>
              <span className="block truncate text-[12.5px] text-muted">{user.username}</span>
              <span className="mt-1 inline-block rounded-md bg-accent-soft px-1.75 py-px text-[12px] font-semibold text-accent-text">
                {user.role}
              </span>
            </span>
          </div>
          <button
            className={ITEM}
            onClick={() => {
              setOpen(false)
              onChangePassword()
            }}
          >
            <IconKey size={17} />
            Change password
          </button>
          <Link className={ITEM} to="/settings" onClick={() => setOpen(false)}>
            <IconShield size={17} />
            Security & devices
          </Link>
          <div className="mt-1.5 border-t border-line pt-1.5">
            <button className={ITEM} onClick={onSignOut}>
              <IconLogout size={17} />
              Sign out
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

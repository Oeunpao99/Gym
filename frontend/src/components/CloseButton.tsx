import { IconClose } from './icons'

/** The X in the top right corner of a side panel. */
export function CloseButton({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" className="ghost -mt-1 -mr-1.5 shrink-0" onClick={onClick} aria-label="Close" title="Close">
      <IconClose size={22} />
    </button>
  )
}

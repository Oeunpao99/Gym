/**
 * One tick: Telegram accepted the message. Two ticks: the person wrote back after it.
 * Telegram never tells a bot that a message was read, so silence always stays at one tick.
 */
export function MessageTicks({ seen }: { seen: boolean }) {
  const label = seen ? 'Seen: they wrote back after this' : 'Sent. Telegram does not tell bots when it is read'
  return (
    <span role="img" aria-label={label} title={label} className="ml-1.5 inline-block align-[-2px]">
      <svg
        width="18"
        height="12"
        viewBox="0 0 18 12"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M1.5 6.5l3 3 7-7.5" />
        {seen && <path d="M8.5 9.5l7.5-7.5" />}
      </svg>
    </span>
  )
}

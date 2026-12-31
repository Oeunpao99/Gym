/** 85 -> "1h 25m", 120 -> "2h". Negative values keep their sign. */
export function formatMinutes(minutes: number): string {
  const total = Math.abs(minutes)
  const hours = Math.floor(total / 60)
  const rest = total % 60
  const text = hours === 0 ? `${rest}m` : rest === 0 ? `${hours}h` : `${hours}h ${rest}m`
  return minutes < 0 ? `-${text}` : text
}

export function formatBalance(minutesLeft: number | null): string {
  if (minutesLeft === null) return 'Unlimited'
  return minutesLeft < 0 ? `${formatMinutes(-minutesLeft)} owed` : `${formatMinutes(minutesLeft)} left`
}

export function minutesSince(iso: string, now: number): number {
  return Math.max(0, Math.floor((now - new Date(iso).getTime()) / 60000))
}

export function formatClock(iso: string): string {
  return new Date(iso).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
}

export function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })
}

/** With the year, for invoices. */
export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString([], { year: 'numeric', month: 'short', day: 'numeric' })
}

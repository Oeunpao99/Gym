const TONES = {
  good: 'text-good',
  warn: 'text-warn',
  bad: 'text-bad',
  info: 'text-info',
  neutral: 'text-muted',
}

/** Keys are lower case; anything not listed is neutral. */
const STATUS_TONE: Record<string, keyof typeof TONES> = {
  active: 'good',
  allowed: 'good',
  paid: 'good',
  free: 'info',
  'no payment yet': 'warn',
  'needs to pay': 'bad',
  'low hours': 'warn',
  'no hours': 'bad',
  expired: 'bad',
  blocked: 'bad',
  not_found: 'bad',
  converted: 'info',
  hot: 'good',
  warm: 'warn',
  new: 'info',
  contacted: 'warn',
  customer: 'good',
}

export function StatusBadge({ status }: { status: string | null | undefined }) {
  const tone = STATUS_TONE[(status ?? '').trim().toLowerCase()] ?? 'neutral'
  return <span className={`font-semibold whitespace-nowrap ${TONES[tone]}`}>{status ?? '—'}</span>
}

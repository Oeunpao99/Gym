import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { getLatestScan, tvStreamUrl } from '../../api/tv'
import { Barbell } from '../../components/Barbell'
import { useSSE } from '../../hooks/useSSE'
import type { TvPayload } from '../../types'
import { formatBalance } from '../../utils/time'

const RESULT_BACKGROUND: Record<string, string> = {
  allowed: 'bg-good',
  blocked: 'bg-bad',
  not_found: 'bg-bad',
}

export function TvKioskPage() {
  const { branch = 'Front Desk' } = useParams<{ branch: string }>()
  const [payload, setPayload] = useState<TvPayload>({ scan: null, member: null })

  async function refresh() {
    setPayload(await getLatestScan(branch))
  }

  useEffect(() => {
    refresh()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [branch])

  useSSE(tvStreamUrl(branch), (data) => setPayload(data as TvPayload), refresh)

  const { scan, member } = payload

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-7 overflow-hidden bg-ink px-6 py-10 text-center text-[clamp(18px,2.2vw,30px)] text-white">
      <h1 className="text-[clamp(22px,2.6vw,38px)] text-flame">{branch}</h1>
      {!scan && (
        <>
          <Barbell className="w-[min(70vw,760px)]" />
          <p className="text-[clamp(34px,5.4vw,88px)] leading-[1.05] font-semibold tracking-[-0.035em]">
            Scan your card to check in
          </p>
          <div className="flex items-center gap-3 text-[clamp(15px,1.5vw,22px)] text-on-ink-muted">
            <span className="size-3 animate-live rounded-full bg-[#5cc886]" />
            Scanner is live
          </div>
        </>
      )}
      {scan && (
        <div
          className={`w-screen px-6 pt-[0.28em] pb-[0.34em] text-[clamp(38px,7vw,116px)] leading-[1.05] font-semibold tracking-[-0.035em] wrap-anywhere ${
            RESULT_BACKGROUND[scan.result ?? ''] ?? ''
          }`}
        >
          {scan.result === 'allowed' && 'Welcome in'}
          {scan.result === 'blocked' && 'See the front desk'}
          {scan.result === 'not_found' && `Card not found: ${scan.member_code}`}
        </div>
      )}
      {member && (
        <div>
          {member.photo_url && (
            <img
              className="mx-auto aspect-square w-[clamp(120px,14vw,220px)] rounded-full object-cover"
              src={member.photo_url}
              alt={member.name}
            />
          )}
          <h2 className="mt-4 mb-2 text-[clamp(32px,5vw,76px)]">{member.name}</h2>
          <p className="my-1">{member.membership_type}</p>
          <p className="my-1">{formatBalance(member.minutes_left)}</p>
        </div>
      )}
      {scan && (
        <p className="text-[clamp(15px,1.5vw,22px)] text-on-ink-muted">
          Scanned at {new Date(scan.scanned_at).toLocaleTimeString()}
        </p>
      )}
    </div>
  )
}

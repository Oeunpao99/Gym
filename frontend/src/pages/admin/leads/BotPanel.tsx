import { useState } from 'react'
import { QRCodeSVG } from 'qrcode.react'
import { connectBot } from '../../../api/leads'
import { errorMessage } from '../../../api/visits'
import type { BotStatus } from '../../../types'

/** The link to share when the bot runs, or how to set it up when it does not. */
export function BotPanel({ bot, onChange }: { bot: BotStatus; onChange: (bot: BotStatus) => void }) {
  const [connecting, setConnecting] = useState(false)
  const [failed, setFailed] = useState<string | null>(null)

  async function connect() {
    setConnecting(true)
    setFailed(null)
    try {
      onChange(await connectBot())
    } catch (err) {
      setFailed(errorMessage(err, 'The bot was not connected. Please try again.'))
    } finally {
      setConnecting(false)
    }
  }

  if (!bot.configured) {
    return (
      <section className="panel mb-4">
        <h3>Connect your Telegram bot</h3>
        <ol className="mt-3 list-decimal space-y-1.5 pl-5 leading-relaxed">
          <li>
            In Telegram, open <strong className="font-semibold">@BotFather</strong>, send <code>/newbot</code> and
            follow its steps.
          </li>
          <li>
            {bot.hosted ? (
              <>
                In Vercel, open Settings, then Environment Variables, and add the token it gives you as{' '}
                <code>TELEGRAM_BOT_TOKEN</code>. Keep it secret.
              </>
            ) : (
              <>
                Paste the token it gives you into <code>backend/.env</code>, after <code>TELEGRAM_BOT_TOKEN=</code>.
                Keep it secret.
              </>
            )}
          </li>
          <li>
            {bot.hosted ? 'Redeploy the site, then connect the bot here.' : 'Restart the backend. The link to share with people appears here.'}
          </li>
        </ol>
      </section>
    )
  }

  const link = bot.username && `https://t.me/${bot.username}`
  return (
    <section className="panel mb-4 flex items-center gap-5 max-sm:flex-col max-sm:items-start">
      {link && <QRCodeSVG value={link} size={84} title="Telegram bot link" className="shrink-0" />}
      <div>
        <h3 className={bot.connected ? 'text-good' : bot.error ? 'text-bad' : ''}>
          {bot.connected
            ? 'Telegram bot is running'
            : bot.error
              ? 'Telegram bot is not working'
              : bot.hosted
                ? 'Telegram bot is not connected yet'
                : 'Connecting to Telegram...'}
        </h3>
        {bot.error && <p className="mt-1.5">{bot.error}.</p>}
        {bot.hosted && !bot.connected && (
          <button className="primary mt-3" onClick={connect} disabled={connecting}>
            {connecting ? 'Connecting...' : 'Connect'}
          </button>
        )}
        {failed && (
          <p className="error-text" role="alert">
            {failed}
          </p>
        )}
        {link && (
          <p className="mt-1.5 text-muted">
            Share{' '}
            <a className="text-link" href={link} target="_blank" rel="noreferrer">
              t.me/{bot.username}
            </a>{' '}
            or print this code. Everyone who starts a chat appears below.
          </p>
        )}
      </div>
    </section>
  )
}

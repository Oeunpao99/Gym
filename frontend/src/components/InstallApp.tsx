import { useEffect, useState } from 'react'
import { IconDownload } from './icons'

/** Chrome and Edge only; not in the TypeScript DOM types. */
interface InstallPromptEvent extends Event {
  prompt: () => Promise<{ outcome: 'accepted' | 'dismissed' }>
}

// The browser fires this once, often before React renders, so it is caught at load.
let savedPrompt: InstallPromptEvent | null = null
const PROMPT_READY = 'install-prompt-ready'

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault()
  savedPrompt = e as InstallPromptEvent
  window.dispatchEvent(new Event(PROMPT_READY))
})

// iPads report themselves as Macs, but Macs have no touch screen.
const isApple =
  /iPhone|iPad|iPod/.test(navigator.userAgent) ||
  (navigator.userAgent.includes('Macintosh') && navigator.maxTouchPoints > 1)

/** Offers to put the app on the home screen. Shows nothing once installed or when unsupported. */
export function InstallApp() {
  const [prompt, setPrompt] = useState(savedPrompt)
  const [showSteps, setShowSteps] = useState(false)
  const [installed, setInstalled] = useState(() => window.matchMedia('(display-mode: standalone)').matches)

  useEffect(() => {
    const onReady = () => setPrompt(savedPrompt)
    const onInstalled = () => setInstalled(true)
    window.addEventListener(PROMPT_READY, onReady)
    window.addEventListener('appinstalled', onInstalled)
    return () => {
      window.removeEventListener(PROMPT_READY, onReady)
      window.removeEventListener('appinstalled', onInstalled)
    }
  }, [])

  if (installed || (!prompt && !isApple)) return null

  async function handleClick() {
    if (!prompt) {
      setShowSteps((shown) => !shown)
      return
    }
    await prompt.prompt()
    // A prompt can only be used once.
    savedPrompt = null
    setPrompt(null)
  }

  return (
    <div>
      <button className="w-full" onClick={handleClick} aria-expanded={prompt ? undefined : showSteps}>
        <IconDownload size={16} />
        Add to home screen
      </button>
      {showSteps && (
        <p className="px-1 pt-2 text-[12.5px] text-muted" role="status">
          Tap the Share button in your browser, then choose <strong>Add to Home Screen</strong>.
        </p>
      )}
    </div>
  )
}

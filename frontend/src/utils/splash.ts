// Long enough for the bar to be loaded and the name to be read, short enough not to hold up the desk.
const MIN_SHOW_MS = 1600
const FADE_MS = 350

/** Fades out the welcome screen in index.html once the app is on the page. */
export function hideSplash() {
  const splash = document.getElementById('splash')
  if (!splash) return
  // performance.now() counts from the start of the page load, so a slow start is not made longer.
  setTimeout(() => {
    splash.classList.add('leaving')
    setTimeout(() => splash.remove(), FADE_MS)
  }, Math.max(0, MIN_SHOW_MS - performance.now()))
}

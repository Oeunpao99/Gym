import { useCallback, useLayoutEffect, useRef, type ReactNode } from 'react'

/**
 * A table that fits any screen. It shows every column when there is room, then hides
 * the cells marked `optional`, and finally turns each row into a card.
 * It measures the real content, so long names or new columns need no fixed breakpoints.
 */
export function FitTable({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)

  const fit = useCallback(() => {
    const wrap = ref.current
    if (!wrap) return
    const labels = [...wrap.querySelectorAll('thead th')].map((th) => th.textContent ?? '')
    wrap.querySelectorAll<HTMLTableRowElement>('tbody tr').forEach((row) => {
      ;[...row.cells].forEach((cell, i) => {
        if (cell.colSpan === 1) cell.dataset.label = labels[i]
      })
    })
    for (const mode of ['full', 'compact', 'cards']) {
      wrap.dataset.fit = mode
      if (wrap.scrollWidth <= wrap.clientWidth) break
    }
  }, [])

  // After every render, because new rows can be wider than the old ones.
  useLayoutEffect(fit)

  useLayoutEffect(() => {
    const wrap = ref.current
    if (!wrap) return
    let width = wrap.clientWidth
    const observer = new ResizeObserver(() => {
      // Changing the layout changes the height, which must not start another round.
      if (wrap.clientWidth === width) return
      width = wrap.clientWidth
      fit()
    })
    observer.observe(wrap)
    document.fonts.ready.then(fit)
    return () => observer.disconnect()
  }, [fit])

  return (
    <div className="table-wrap" ref={ref}>
      <table>{children}</table>
    </div>
  )
}

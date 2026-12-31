/** The height a menu gets before it is shortened; matches --menu-medium in index.css, plus margins. */
const MENU_ROOM = 340
/** Keeps the field clear of the top bar. */
const TOP_ROOM = 90

function scrollerOf(element: Element): Element {
  for (let parent = element.parentElement; parent; parent = parent.parentElement) {
    if (parent.scrollHeight > parent.clientHeight && /auto|scroll/.test(getComputedStyle(parent).overflowY))
      return parent
  }
  return document.scrollingElement ?? document.documentElement
}

/**
 * Dropdown menus open below their field. When a field is near the bottom of the screen,
 * this scrolls it up first, so that the menu has room below.
 */
export function makeRoomForMenus() {
  if (!CSS.supports('appearance', 'base-select')) return
  // Both listen in the capture phase, because the side panels stop clicks from bubbling up.
  let waiting: HTMLSelectElement | null = null

  document.addEventListener(
    'mousedown',
    (e) => {
      waiting = null
      const select = e.target
      if (!(select instanceof HTMLSelectElement) || e.button !== 0 || select.disabled || select.matches(':open')) return
      if (window.innerHeight - select.getBoundingClientRect().bottom >= MENU_ROOM) return
      // Open on click instead: scrolling with the button still down would release it on an option.
      e.preventDefault()
      waiting = select
    },
    true,
  )

  document.addEventListener(
    'click',
    (e) => {
      if (!waiting || e.target !== waiting) return
      const select = waiting
      waiting = null
      const { top, bottom } = select.getBoundingClientRect()
      const missing = MENU_ROOM - (window.innerHeight - bottom)
      scrollerOf(select).scrollBy({ top: Math.max(0, Math.min(missing, top - TOP_ROOM)) })
      select.focus()
      select.showPicker()
    },
    true,
  )
}

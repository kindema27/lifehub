// Back gesture / Android back button: close the topmost open sheet or picker first, then go back a page.
import { useEffect, useRef } from 'react'

const stack: (() => void)[] = []

/** Closes the topmost overlay; false if none is open. */
export function closeTopOverlay(): boolean {
  const fn = stack.pop()
  if (!fn) return false
  fn()
  return true
}

/** Registers an open overlay so that "back" (and Esc) closes it instead of leaving the page. */
export function useBackClose(open: boolean, onClose: () => void) {
  const ref = useRef(onClose)
  ref.current = onClose
  useEffect(() => {
    if (!open) return
    const fn = () => ref.current()
    stack.push(fn)
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && stack[stack.length - 1] === fn) { stack.pop(); fn() }
    }
    window.addEventListener('keydown', onKey)
    return () => {
      const i = stack.lastIndexOf(fn)
      if (i >= 0) stack.splice(i, 1)
      window.removeEventListener('keydown', onKey)
    }
  }, [open])
}

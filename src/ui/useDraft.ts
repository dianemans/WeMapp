import { useEffect, useRef, useState } from 'react'

const SAVE_DELAY_MS = 400

/**
 * Local copy of a stored value for text inputs: saving straight to IndexedDB on every keystroke
 * re-renders from an async query and makes the caret jump.
 */
export function useDraft<T>(value: T, save: (next: T) => void) {
  const [draft, setDraft] = useState(value)
  const pending = useRef<{ value: T; timer: number } | null>(null)
  const saveRef = useRef(save)
  saveRef.current = save

  useEffect(() => {
    if (!pending.current) setDraft(value)
  }, [value])

  useEffect(() => () => flush(), [])

  function flush() {
    if (!pending.current) return
    clearTimeout(pending.current.timer)
    saveRef.current(pending.current.value)
    pending.current = null
  }

  function change(next: T) {
    setDraft(next)
    if (pending.current) clearTimeout(pending.current.timer)
    pending.current = { value: next, timer: window.setTimeout(flush, SAVE_DELAY_MS) }
  }

  return [draft, change, flush] as const
}

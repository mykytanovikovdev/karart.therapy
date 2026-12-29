import { useCallback, useEffect, useRef, type RefObject } from 'react'

/** An insertion in a text goes to the server and back before it becomes a part of the text. */
const SETTLING = 1200

/** Tells how many milliseconds to wait before a button may save what was typed last. */
export function useSettling(button: RefObject<HTMLElement | null>): () => number {
  const changedAt = useRef(0)

  useEffect(() => {
    // An insertion is chosen from a menu by a click, without an input.
    const remember = ({ target }: Event) => {
      if (!button.current?.contains(target as Node)) changedAt.current = Date.now()
    }
    document.addEventListener('input', remember, true)
    document.addEventListener('click', remember, true)
    return () => {
      document.removeEventListener('input', remember, true)
      document.removeEventListener('click', remember, true)
    }
  }, [button])

  return useCallback(() => Math.max(0, changedAt.current + SETTLING - Date.now()), [])
}

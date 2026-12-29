'use client'

import {
  PublishButton,
  useDocumentInfo,
  useForm,
  useFormModified,
  useFormProcessing,
  useFormSubmitted,
} from '@payloadcms/ui'
import { useEffect, useRef, type MouseEvent } from 'react'

import { ui } from '@/content/ui.ru'

/** An insertion in a text goes to the server and back before it becomes a part of the text. */
const SETTLING = 1200

/**
 * The button of Payload with three corrections: it says when there is nothing to publish, works again after
 * a refusal, and lets the last typed words arrive.
 */
export function PublishedButton() {
  const { hasPublishedDoc, unpublishedVersionCount } = useDocumentInfo()
  const { setModified } = useForm()
  const isModified = useFormModified()
  const isProcessing = useFormProcessing()
  // Stays true only after a refusal.
  const isRefused = useFormSubmitted()
  const changedAt = useRef(0)
  const waiting = useRef<ReturnType<typeof setTimeout>>(undefined)
  const own = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (isRefused && !isProcessing && !isModified) setModified(true)
  }, [isRefused, isProcessing, isModified, setModified])

  useEffect(() => {
    // An insertion is chosen from a menu by a click, without an input.
    const remember = ({ target }: Event) => {
      if (!own.current?.contains(target as Node)) changedAt.current = Date.now()
    }
    document.addEventListener('input', remember, true)
    document.addEventListener('click', remember, true)
    return () => {
      document.removeEventListener('input', remember, true)
      document.removeEventListener('click', remember, true)
      clearTimeout(waiting.current)
    }
  }, [])

  const wait = (event: MouseEvent<HTMLDivElement>) => {
    const rest = changedAt.current + SETTLING - Date.now()
    const button = (event.target as Element).closest('button')
    if (rest <= 0 || !button) return
    event.stopPropagation()
    clearTimeout(waiting.current)
    waiting.current = setTimeout(() => {
      button.click()
    }, rest)
  }

  const isPublished = !isModified && hasPublishedDoc && unpublishedVersionCount === 0
  return (
    <div ref={own} onClickCapture={wait}>
      <PublishButton label={isPublished ? ui.published : undefined} />
    </div>
  )
}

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

import { published } from '@/content/admin.ru'

import { useSettling } from './use-settling'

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
  const waiting = useRef<ReturnType<typeof setTimeout>>(undefined)
  const own = useRef<HTMLDivElement>(null)
  const settling = useSettling(own)

  useEffect(() => {
    if (isRefused && !isProcessing && !isModified) setModified(true)
  }, [isRefused, isProcessing, isModified, setModified])

  useEffect(
    () => () => {
      clearTimeout(waiting.current)
    },
    [],
  )

  const wait = (event: MouseEvent<HTMLDivElement>) => {
    const rest = settling()
    const button = (event.target as Element).closest('button')
    if (rest === 0 || !button) return
    event.stopPropagation()
    clearTimeout(waiting.current)
    waiting.current = setTimeout(() => {
      button.click()
    }, rest)
  }

  const isPublished = !isModified && hasPublishedDoc && unpublishedVersionCount === 0
  return (
    <div ref={own} onClickCapture={wait}>
      <PublishButton label={isPublished ? published : undefined} />
    </div>
  )
}

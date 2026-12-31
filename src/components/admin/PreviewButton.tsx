'use client'

import {
  Button,
  useDocumentInfo,
  useForm,
  useFormModified,
  useFormProcessing,
} from '@payloadcms/ui'
import { useEffect, useRef } from 'react'

import { preview } from '@/content/editing.ru'
import { hasStory } from '@/lib/events/story'
import { eventPath, METHOD_SLUG, methodPath } from '@/lib/paths'
import type { EventItem } from '@/payload-types'

import { useSettling } from './use-settling'

/** Shows the draft on the site. What is not saved yet is saved first: the site reads the database. */
export function PreviewButton({ path }: { path: string }) {
  const { id, collectionSlug, globalSlug, setUnpublishedVersionCount } = useDocumentInfo()
  const { submit, getDataByPath, disabled } = useForm()
  const isModified = useFormModified()
  const isSaving = useFormProcessing()
  const own = useRef<HTMLDivElement>(null)
  const settling = useSettling(own)
  const hasChanges = useRef(isModified)

  useEffect(() => {
    hasChanges.current = isModified
  }, [isModified])

  const saveDraft = async (): Promise<boolean> => {
    const document = globalSlug
      ? `globals/${globalSlug}`
      : [collectionSlug, id].filter(Boolean).join('/')
    const saved = await submit({
      action: `/api/${document}?depth=0&draft=true`,
      method: id ? 'PATCH' : 'POST',
      overrides: { _status: 'draft' },
      skipValidation: true,
    })
    if (!saved?.res.ok) return false
    setUnpublishedVersionCount((count) => count + 1)
    return true
  }

  /** A draft may have no page of its own yet: then the list opens. */
  const ownPage = (): string | undefined => {
    if (collectionSlug === 'methods') {
      const slug = getDataByPath<string | null>('slug') ?? ''
      return METHOD_SLUG.test(slug) ? methodPath(slug) : undefined
    }
    if (collectionSlug === 'events' && id) {
      const story = getDataByPath<EventItem['story']>('story')
      return hasStory({ story }) ? eventPath(Number(id)) : undefined
    }
    return undefined
  }

  const open = async () => {
    // Safari opens a tab only right after a tap, so it waits for the draft empty.
    const tab = window.open('', '_blank')
    if (!tab) return
    // The last typed words may make the form modified only now.
    await new Promise((resolve) => setTimeout(resolve, settling()))
    if (hasChanges.current) {
      tab.document.body.textContent = preview.saving
      if (!(await saveDraft())) {
        tab.close()
        return
      }
    }
    tab.location.href = `/api/preview/on?path=${encodeURIComponent(ownPage() ?? path)}`
  }

  if (collectionSlug && !id && !isModified) return null
  return (
    <div ref={own}>
      <Button
        buttonStyle="secondary"
        size="medium"
        disabled={disabled || isSaving}
        onClick={() => void open()}
      >
        {preview.open}
      </Button>
    </div>
  )
}

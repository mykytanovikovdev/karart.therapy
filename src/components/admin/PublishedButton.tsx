'use client'

import { PublishButton, useDocumentInfo, useFormModified } from '@payloadcms/ui'

import { ui } from '@/content/ui.ru'

/** Payload only turns its button gray when there is nothing to publish, and that looks like a failure. */
export function PublishedButton() {
  const { hasPublishedDoc, unpublishedVersionCount } = useDocumentInfo()
  const isPublished = !useFormModified() && hasPublishedDoc && unpublishedVersionCount === 0
  return <PublishButton label={isPublished ? ui.published : undefined} />
}

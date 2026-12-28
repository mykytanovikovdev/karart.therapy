'use client'

import { Button, useDocumentInfo, useForm, useFormModified } from '@payloadcms/ui'

import { ui } from '@/content/ui.ru'
import { methodPath } from '@/lib/paths'

/** Shows the draft on the site. What is not saved yet is saved first: the site reads the database. */
export function PreviewButton({ path }: { path: string }) {
  const { id, collectionSlug, globalSlug, setUnpublishedVersionCount } = useDocumentInfo()
  const { submit, getDataByPath, disabled } = useForm()
  const isModified = useFormModified()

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

  const open = async () => {
    // Safari opens a tab only right after a tap, so it waits for the draft empty.
    const tab = window.open('', '_blank')
    if (!tab) return
    if (isModified) {
      tab.document.body.textContent = ui.preview.saving
      if (!(await saveDraft())) {
        tab.close()
        return
      }
    }
    const slug = collectionSlug === 'methods' && getDataByPath<string>('slug')
    const page = slug ? methodPath(slug) : path
    tab.location.href = `/api/preview/on?path=${encodeURIComponent(page)}`
  }

  if (collectionSlug && !id && !isModified) return null
  return (
    <Button buttonStyle="secondary" size="medium" disabled={disabled} onClick={() => void open()}>
      {ui.preview.open}
    </Button>
  )
}

import config from '@payload-config'
import { buildEditorState } from '@payloadcms/richtext-lexical'
import { draftMode, headers } from 'next/headers'
import { getPayload, type FlattenedField, type TypedUser } from 'payload'
import { cache } from 'react'

import { ui } from '@/content/ui.ru'

/** The signed-in person who looks at drafts. The cookie of the preview alone opens nothing: docs/preview.md. */
export const getViewer = cache(async (): Promise<TypedUser | null> => {
  const { isEnabled } = await draftMode()
  if (!isEnabled) return null
  const payload = await getPayload({ config })
  const { user } = await payload.auth({ headers: await headers() })
  return user
})

type Data = Record<string, unknown>

const isData = (value: unknown): value is Data => typeof value === 'object' && value !== null

function placeholder(field: FlattenedField): unknown {
  const gap = ui.preview.gap(typeof field.label === 'string' ? field.label : field.name)
  switch (field.type) {
    case 'text':
    case 'textarea':
    case 'date':
      return gap
    case 'richText':
      return buildEditorState({ text: gap })
    case 'number':
      return 0
    case 'select': {
      const [first] = field.options
      return typeof first === 'object' ? first.value : first
    }
    default:
      return null
  }
}

/** Pages count on required fields, but a draft may have gaps: they are named in place of the text. */
export function fillGaps<T extends object>(document: T, fields: FlattenedField[]): T {
  const data = document as Data
  const filled: Data = { ...data }
  for (const field of fields) {
    const value = data[field.name]
    if ('flattenedFields' in field) {
      const fill = (part: unknown) => fillGaps(isData(part) ? part : {}, field.flattenedFields)
      filled[field.name] =
        field.type === 'array' ? ((value ?? []) as unknown[]).map(fill) : fill(value)
    } else if ('required' in field && field.required && (value ?? '') === '') {
      filled[field.name] = placeholder(field)
    }
  }
  return filled as T
}

import type {
  ArrayField,
  Field,
  GroupField,
  NumberField,
  RichTextField,
  TextareaField,
  TextField,
  TextFieldSingleValidation,
  UploadField,
} from 'payload'
import { text } from 'payload/shared'

import { PLACE_HINT } from '@/lib/first-meeting'

interface Options {
  /** On by default: a draft may have gaps, a published page may not. */
  required?: boolean
  description?: string
}

export const line = (
  name: string,
  label: string,
  { required = true, description }: Options = {},
): TextField => ({ name, type: 'text', label, required, admin: { description } })

export const paragraphs = (
  name: string,
  label: string,
  { required = true, description }: Options = {},
): TextareaField => ({ name, type: 'textarea', label, required, admin: { description } })

export const richText = (
  name: string,
  label: string,
  { required = true, description }: Options = {},
): RichTextField => ({ name, type: 'richText', label, required, admin: { description } })

/** One textarea instead of an array: on a phone it is easier to edit, reorder and paste. */
export const list = (name: string, label: string, hint = ''): TextareaField =>
  paragraphs(name, label, { description: `Каждый пункт — с новой строки. ${hint}`.trim() })

export const section = (name: string, label: string, fields: Field[]): GroupField => ({
  name,
  type: 'group',
  label,
  fields,
})

interface Rows {
  label: string
  /** What the button adds, in the accusative: «Добавить причину». */
  one: string
  fields: [TextField, ...Field[]]
}

/** Collapsed rows are named by their first field. */
export const rows = (name: string, { label, one, fields }: Rows): ArrayField => ({
  name,
  type: 'array',
  label,
  labels: { singular: one, plural: label },
  required: true,
  admin: {
    initCollapsed: true,
    components: {
      RowLabel: {
        path: '/components/admin/RowTitle#RowTitle',
        clientProps: { field: fields[0].name },
      },
    },
  },
  fields,
})

export const closing = (): GroupField =>
  section('closing', 'Приглашение внизу страницы', [
    line('title', 'Заголовок'),
    paragraphs('text', 'Текст', { description: PLACE_HINT }),
  ])

export const photo = (
  name: string,
  label: string,
  { required = true, description }: Options = {},
): UploadField => ({
  name,
  type: 'upload',
  relationTo: 'media',
  label,
  required,
  admin: { description },
})

export const price = (name: string, label: string): NumberField => ({
  name,
  type: 'number',
  label,
  required: true,
  min: 0,
})

interface Pattern extends Options {
  pattern: RegExp
  message: string
}

export const matching = (
  name: string,
  label: string,
  { pattern, message, required = true, description }: Pattern,
): TextField => {
  const validate: TextFieldSingleValidation = (value, options) =>
    value && !pattern.test(value) ? message : text(value, options)

  return { name, type: 'text', label, required, validate, admin: { description } }
}

export const webAddress = (name: string, label: string, options?: Options): TextField =>
  matching(name, label, {
    pattern: /^https:\/\/[^\s/]+\.\S+$/,
    message: 'Скопируйте адрес целиком: он начинается с https://',
    ...options,
  })

import { getTranslation } from '@payloadcms/translations'
import {
  APIError,
  type CollectionBeforeDeleteHook,
  type FlattenedField,
  type PayloadRequest,
} from 'payload'

import { insertionFields } from './story'

type Values = Record<string, unknown>

interface TextNode {
  type: string
  children?: TextNode[]
  fields?: Values
}

const canHoldPhoto = (fields: FlattenedField[]): boolean =>
  fields.some((field) =>
    field.type === 'upload'
      ? field.relationTo === 'media'
      : field.type === 'richText' ||
        ('flattenedFields' in field && canHoldPhoto(field.flattenedFields)),
  )

const photosInText = ({ type, children = [], fields = {} }: TextNode): unknown[] =>
  type === 'block'
    ? photosIn(insertionFields.get(String(fields.blockType)) ?? [], fields)
    : children.flatMap(photosInText)

const photosIn = (fields: FlattenedField[], values: Values): unknown[] =>
  fields.flatMap((field) => {
    const value = [values[field.name] ?? []].flat()
    if (field.type === 'upload') return field.relationTo === 'media' ? value : []
    if (field.type === 'richText') {
      return value.flatMap((text) => photosInText((text as { root: TextNode }).root))
    }
    if (!('flattenedFields' in field)) return []
    return value.flatMap((row) => photosIn(field.flattenedFields, row as Values))
  })

/** Until the first publication the table keeps the very first draft, and nobody sees it any more. */
const isShown = (document: object, isDraft: boolean): boolean =>
  isDraft || !('_status' in document) || document._status === 'published'

/** Names of the places where the photo stands, on the site or in a draft. */
async function findPlaces(photo: number | string, req: PayloadRequest): Promise<string[]> {
  const { payload, i18n } = req
  const read = { depth: 0, req } as const

  const lists = payload.config.collections
    .filter(({ flattenedFields }) => canHoldPhoto(flattenedFields))
    .flatMap(({ slug, flattenedFields, labels }) =>
      [false, true].map(async (draft) => {
        const collection = slug
        const { docs } = await payload.find({ ...read, collection, draft, pagination: false })
        return docs
          .filter((doc) => isShown(doc, draft))
          .filter((doc) => photosIn(flattenedFields, doc as unknown as Values).includes(photo))
          .map((doc) => {
            const section = getTranslation(labels.plural, i18n)
            return 'title' in doc && doc.title ? `${section}: ${doc.title}` : section
          })
      }),
    )
  const pages = payload.config.globals
    .filter(({ flattenedFields }) => canHoldPhoto(flattenedFields))
    .flatMap(({ slug, flattenedFields, label }) =>
      [false, true].map(async (draft) => {
        const page = await payload.findGlobal({ ...read, slug: slug, draft })
        const isHere =
          isShown(page, draft) &&
          photosIn(flattenedFields, page as unknown as Values).includes(photo)
        return isHere ? [getTranslation(label, i18n)] : []
      }),
    )

  return [...new Set((await Promise.all([...pages, ...lists])).flat())]
}

/** Without it the photo would silently disappear from the page. */
export const refuseUsedPhoto: CollectionBeforeDeleteHook = async ({ id, req }) => {
  const places = await findPlaces(id, req)
  if (places.length === 0) return

  const where = places.map((place) => `«${place}»`).join(', ')
  throw new APIError(
    `Это фото сейчас стоит здесь: ${where}. Сначала выберите там другое, а потом удалите это.`,
    400,
    null,
    true,
  )
}

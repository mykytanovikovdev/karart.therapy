import {
  APIError,
  type CollectionBeforeOperationHook,
  type CollectionConfig,
  type NumberField,
} from 'payload'

import { stripMetadata } from '@/lib/admin/strip-metadata'

import { anyone, signedIn } from './access'
import { refuseUsedPhoto } from './photo-usage'

/** The original file is public, and phones write the place of shooting into it. */
const removeMetadata: CollectionBeforeOperationHook = ({ req }) => {
  if (!req.file) return

  try {
    req.file.data = stripMetadata(req.file.data)
    req.file.size = req.file.data.length
  } catch {
    throw new APIError(
      'Файл повреждён. Сохраните фото заново и загрузите ещё раз.',
      400,
      null,
      true,
    )
  }
}

/** Percent from the left or from the top. The component focalPoint sets both. */
const coordinate = (name: 'focalX' | 'focalY'): NumberField => ({
  name,
  type: 'number',
  // A plain number would become a part of the schema and rebuild the table.
  defaultValue: () => 50,
  min: 0,
  max: 100,
  admin: { hidden: true },
})

export const Media: CollectionConfig = {
  slug: 'media',
  labels: { singular: 'Фото', plural: 'Фото' },
  admin: {
    group: 'Файлы',
    defaultColumns: ['filename', 'alt', 'updatedAt'],
    description:
      'Загрузите фото здесь, а потом выберите его на нужной странице. После «Сохранить» изменения сразу видны на сайте.',
    hideAPIURL: true,
  },
  access: {
    create: signedIn,
    read: anyone,
    update: signedIn,
    delete: signedIn,
  },
  hooks: { beforeOperation: [removeMetadata], beforeDelete: [refuseUsedPhoto] },
  fields: [
    {
      name: 'alt',
      type: 'text',
      label: 'Что на фото',
      required: true,
      admin: { description: 'Одна короткая фраза: для поиска и для тех, кто не видит картинку.' },
    },
    coordinate('focalX'),
    coordinate('focalY'),
    {
      name: 'focalPoint',
      type: 'ui',
      admin: {
        components: { Field: '/components/admin/FocalPoint#FocalPoint' },
        disableListColumn: true,
      },
    },
  ],
  upload: {
    // Both need sharp, which does not run on Workers. The fields above replace the focal point.
    crop: false,
    focalPoint: false,
    // removeMetadata has to know every format in this list.
    mimeTypes: ['image/jpeg', 'image/png', 'image/webp'],
    pasteURL: false,
  },
}

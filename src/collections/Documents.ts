import type { CollectionBeforeOperationHook, CollectionConfig } from 'payload'

import { line } from '@/fields'

import { anyone, signedIn } from './access'

const PDF = 'application/pdf'

/** The type comes from the browser, Payload checks only how it begins, and the file is served with it. */
const fixType: CollectionBeforeOperationHook = ({ req }) => {
  if (req.file?.mimetype.startsWith(PDF)) req.file.mimetype = PDF
}

export const Documents: CollectionConfig = {
  slug: 'documents',
  labels: { singular: 'Документ', plural: 'Документы' },
  typescript: { interface: 'DocumentFile' },
  admin: {
    group: 'Файлы',
    useAsTitle: 'title',
    defaultColumns: ['title', 'filename', 'updatedAt'],
    description:
      'PDF, которые посетители могут скачать. После «Сохранить» изменения сразу видны на сайте.',
    hideAPIURL: true,
  },
  access: {
    create: signedIn,
    read: anyone,
    update: signedIn,
    delete: signedIn,
  },
  hooks: { beforeOperation: [fixType] },
  fields: [line('title', 'Название')],
  upload: { mimeTypes: [PDF], pasteURL: false },
}

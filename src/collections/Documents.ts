import type { CollectionConfig } from 'payload'

import { line } from '@/fields'

import { anyone, signedIn } from './access'

export const Documents: CollectionConfig = {
  slug: 'documents',
  labels: { singular: 'Документ', plural: 'Документы' },
  typescript: { interface: 'DocumentFile' },
  admin: {
    group: 'Файлы',
    useAsTitle: 'title',
    defaultColumns: ['title', 'filename', 'updatedAt'],
    description: 'PDF, которые посетители могут скачать.',
    hideAPIURL: true,
  },
  access: {
    create: signedIn,
    read: anyone,
    update: signedIn,
    delete: signedIn,
  },
  fields: [line('title', 'Название')],
  upload: { mimeTypes: ['application/pdf'], pasteURL: false },
}

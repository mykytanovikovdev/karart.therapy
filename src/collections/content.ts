import type { CollectionConfig } from 'payload'

import { previewButton, PUBLISH_BUTTON } from '@/components/admin/document-buttons'

import { publishedOrSignedIn, signedIn } from './access'

interface ContentCollection extends Omit<CollectionConfig, 'access' | 'versions'> {
  /** Where the entries are on the site. */
  path: string
}

/** What every list of the site has in common: drafts, access and the place in the menu. */
export const contentCollection = ({
  path,
  admin,
  ...config
}: ContentCollection): CollectionConfig => ({
  ...config,
  admin: {
    group: 'Сайт',
    useAsTitle: 'title',
    hideAPIURL: true,
    components: {
      edit: { beforeDocumentControls: [previewButton(path)], PublishButton: PUBLISH_BUTTON },
    },
    ...admin,
  },
  access: {
    create: signedIn,
    read: publishedOrSignedIn,
    readVersions: signedIn,
    update: signedIn,
    delete: signedIn,
  },
  versions: { maxPerDoc: 20, drafts: true },
})

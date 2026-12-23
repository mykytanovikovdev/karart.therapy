import type { CollectionConfig } from 'payload'

import { publishedOrSignedIn, signedIn } from './access'

type ContentCollection = Omit<CollectionConfig, 'access' | 'versions'>

/** What every list of the site has in common: drafts, access and the place in the menu. */
export const contentCollection = ({ admin, ...config }: ContentCollection): CollectionConfig => ({
  ...config,
  admin: { group: 'Содержимое', useAsTitle: 'title', hideAPIURL: true, ...admin },
  access: {
    create: signedIn,
    read: publishedOrSignedIn,
    readVersions: signedIn,
    update: signedIn,
    delete: signedIn,
  },
  versions: { maxPerDoc: 20, drafts: true },
})

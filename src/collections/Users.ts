import type { CollectionConfig } from 'payload'

import { signedIn } from './access'

export const Users: CollectionConfig = {
  slug: 'users',
  auth: true,
  admin: { useAsTitle: 'email' },
  access: {
    create: signedIn,
    read: signedIn,
    update: signedIn,
    delete: signedIn,
    unlock: signedIn,
    admin: ({ req }) => Boolean(req.user),
  },
  fields: [],
}

import type { CollectionConfig } from 'payload'

import { anyone, signedIn } from './access'

export const Media: CollectionConfig = {
  slug: 'media',
  access: {
    create: signedIn,
    read: anyone,
    update: signedIn,
    delete: signedIn,
  },
  fields: [{ name: 'alt', type: 'text', required: true }],
  upload: {
    // Cropping needs sharp, which does not run on Workers.
    crop: false,
    focalPoint: true,
    // Formats that Cloudflare Images can transform, so no HEIC.
    mimeTypes: ['image/jpeg', 'image/png', 'image/webp', 'image/avif'],
  },
}

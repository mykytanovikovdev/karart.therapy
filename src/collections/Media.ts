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
    // Cropping needs sharp, which Workers do not have. The focal point is only stored here
    // and applied with CSS when the image is rendered.
    crop: false,
    focalPoint: true,
    // HEIC and other formats that Cloudflare Images cannot transform are rejected on upload.
    mimeTypes: ['image/jpeg', 'image/png', 'image/webp', 'image/avif'],
  },
}

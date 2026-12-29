import type { CustomComponent } from 'payload'

/** The button «Посмотреть на сайте» of a page or of an entry that is shown on it. */
export const previewButton = (path: string): CustomComponent => ({
  path: '/components/admin/PreviewButton#PreviewButton',
  clientProps: { path },
})

export const PUBLISH_BUTTON = '/components/admin/PublishedButton#PublishedButton'

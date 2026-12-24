import type { Metadata } from 'next'

import type { Media, Meta } from '@/payload-types'

import { getPage, getSite } from './content'
import { pageTitle } from './page-title'
import { pagePaths, type PageSlug } from './paths'
import { photoUrl } from './photo'

const isLoaded = (image: Meta['image']): image is Media =>
  typeof image === 'object' && image !== null

export async function pageMetadata(slug: PageSlug): Promise<Metadata> {
  const [page, { settings }] = await Promise.all([getPage(slug), getSite()])
  if (!page) return {}

  const title = page.meta?.title ?? pageTitle(page.title, settings.name)
  const description = page.meta?.description ?? page.lead
  const image = [page.meta?.image, settings.shareImage].find(isLoaded)

  return {
    title,
    description,
    alternates: { canonical: pagePaths[slug] },
    openGraph: {
      title,
      description,
      url: pagePaths[slug],
      siteName: settings.name,
      locale: 'ru_RU',
      type: 'website',
      images: image?.filename
        ? [{ url: photoUrl(image.filename, 1200), alt: image.alt }]
        : undefined,
    },
  }
}

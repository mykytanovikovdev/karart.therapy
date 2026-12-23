import type { Metadata } from 'next'

import { NotFoundMessage } from '@/components/site/NotFoundMessage'
import { SiteDocument } from '@/components/site/SiteDocument'
import { ui } from '@/content/ui.ru'

export const metadata: Metadata = { title: ui.notFound.title }

/** An address that no route has. The site and the admin panel have separate layouts, so neither fits. */
export default function GlobalNotFound() {
  return (
    <SiteDocument>
      <NotFoundMessage />
    </SiteDocument>
  )
}

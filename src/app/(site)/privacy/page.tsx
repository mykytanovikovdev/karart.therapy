import { notFound } from 'next/navigation'

import { Breadcrumbs } from '@/components/site/Breadcrumbs'
import { ReadingPage } from '@/components/site/ReadingPage'
import { getPage } from '@/lib/content'
import { pageMetadata } from '@/lib/search/metadata'

export const generateMetadata = () => pageMetadata('privacy')

export default async function PrivacyPage() {
  const page = await getPage('privacy')
  if (!page) notFound()

  return (
    <>
      <Breadcrumbs slug="privacy" title={page.title} />
      <ReadingPage page={page} />
    </>
  )
}

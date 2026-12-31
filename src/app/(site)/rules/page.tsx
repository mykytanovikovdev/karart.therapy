import { notFound } from 'next/navigation'

import { Breadcrumbs } from '@/components/site/Breadcrumbs'
import { ReadingPage } from '@/components/site/ReadingPage'
import { getPage } from '@/lib/content'
import { pageMetadata } from '@/lib/search/metadata'

export const generateMetadata = () => pageMetadata('rules')

export default async function RulesPage() {
  const page = await getPage('rules')
  if (!page) notFound()

  return (
    <>
      <Breadcrumbs slug="rules" title={page.title} />
      <ReadingPage page={page} file={page.consent} />
    </>
  )
}

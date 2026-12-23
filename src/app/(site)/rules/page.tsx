import { notFound } from 'next/navigation'

import { Breadcrumbs } from '@/components/site/Breadcrumbs'
import { ReadingPage } from '@/components/site/ReadingPage'
import { ui } from '@/content/ui.ru'
import { getPage } from '@/lib/content'
import { pageMetadata } from '@/lib/metadata'

export const generateMetadata = () => pageMetadata('rules')

export default async function RulesPage() {
  const page = await getPage('rules')
  if (!page) notFound()
  const { consent } = page

  return (
    <>
      <Breadcrumbs slug="rules" title={page.title} />
      <ReadingPage page={page}>
        {typeof consent === 'object' && consent?.url && (
          <p>
            <a href={consent.url} download>
              {ui.download(consent.title)}
            </a>
          </p>
        )}
      </ReadingPage>
    </>
  )
}

import type { Metadata } from 'next'

import { ArtTherapy } from '@/components/home/ArtTherapy'
import { Closing } from '@/components/home/Closing'
import { Hero } from '@/components/home/Hero'
import { Methods } from '@/components/home/Methods'
import { Requests } from '@/components/home/Requests'
import { Steps } from '@/components/home/Steps'
import { Thread } from '@/components/home/thread/Thread'
import { JsonLd } from '@/components/site/JsonLd'
import { PageIntro } from '@/components/site/PageIntro'
import { ui } from '@/content/ui.ru'
import { getFirstMeeting, getMethods, getPage, getSite, isLoaded } from '@/lib/content'
import { withFirstMeeting } from '@/lib/first-meeting'
import { toLines } from '@/lib/lines'
import { pageMetadata } from '@/lib/search/metadata'
import { siteFacts } from '@/lib/search/structured-data'

export async function generateMetadata(): Promise<Metadata> {
  return { title: ui.placeholder.title, ...(await pageMetadata('home')) }
}

export default async function HomePage() {
  const [page, site, allMethods, firstMeeting] = await Promise.all([
    getPage('home'),
    getSite(),
    getMethods(),
    getFirstMeeting(),
  ])
  if (!page) return <PageIntro title={ui.placeholder.title} lead={ui.placeholder.text} />

  const { requests, artTherapy, start, closing } = page
  const methods = page.methods.items.flatMap(
    (item) => allMethods.find(({ id }) => id === (isLoaded(item) ? item.id : item)) ?? [],
  )

  return (
    <>
      <JsonLd data={siteFacts(site)} />
      <Hero page={page} />
      <Requests {...requests} />
      <ArtTherapy {...artTherapy} />
      {methods.length > 0 && <Methods title={page.methods.title} methods={methods} />}
      <Steps title={start.title} steps={toLines(withFirstMeeting(start.steps, firstMeeting))} />
      <Closing title={closing.title} text={withFirstMeeting(closing.text, firstMeeting)} />
      <Thread />
    </>
  )
}

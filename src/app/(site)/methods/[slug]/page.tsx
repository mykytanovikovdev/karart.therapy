import Link from 'next/link'
import { notFound } from 'next/navigation'
import type { CSSProperties } from 'react'

import { MaterialSection } from '@/components/method/MaterialSection'
import { materials } from '@/components/method/materials'
import { MethodDrawing } from '@/components/method/MethodDrawing'
import { MethodPhoto } from '@/components/method/MethodPhoto'
import { MethodSteps } from '@/components/method/MethodSteps'
import { OnThread } from '@/components/method/OnThread'
import { Columns } from '@/components/page/Columns'
import { Opening } from '@/components/page/Opening'
import { Paragraphs } from '@/components/page/Paragraphs'
import { Section } from '@/components/page/Section'
import { TextLink } from '@/components/page/TextLink'
import { Breadcrumbs } from '@/components/site/Breadcrumbs'
import { ButtonLink } from '@/components/site/ButtonLink'
import { ui } from '@/content/ui.ru'
import { getFirstMeeting, getMethods, getMethodSlugs, getPage, isLoaded } from '@/lib/content'
import { withFirstMeeting } from '@/lib/first-meeting'
import { methodMetadata } from '@/lib/search/metadata'
import { methodPath, pagePaths } from '@/lib/paths'
import { typograph } from '@/lib/typograph'

import styles from './page.module.scss'

export const generateStaticParams = async () => (await getMethodSlugs()).map((slug) => ({ slug }))

export const generateMetadata = async ({ params }: PageProps<'/methods/[slug]'>) =>
  methodMetadata((await params).slug)

export default async function MethodPage({ params }: PageProps<'/methods/[slug]'>) {
  const { slug } = await params
  const [page, methods, firstMeeting] = await Promise.all([
    getPage('methods-page'),
    getMethods(),
    getFirstMeeting(),
  ])
  const method = methods.find((item) => item.slug === slug)
  if (!page || !method) notFound()

  const { title, lead, theme, photo, process, materials: whatIsUsed } = method
  const { meeting, note } = page
  const others = methods.filter((item) => item !== method)

  return (
    <>
      <Breadcrumbs
        slug="methods-page"
        title={page.title}
        entry={{ title, href: methodPath(slug) }}
      />
      <Opening
        title={title}
        lead={lead}
        parent={{ href: pagePaths['methods-page'], label: ui.home.allMethods }}
        picture={<MethodDrawing theme={theme} hasThread />}
      >
        <ButtonLink href={pagePaths.booking}>{ui.booking.full}</ButtonLink>
      </Opening>
      <MaterialSection theme={theme} text={whatIsUsed} />
      <Section paper="cream" edge={[materials[theme].end]}>
        <h2>{typograph(meeting.title)}</h2>
        <div className={styles.meeting}>
          <MethodSteps texts={[meeting.before, process, meeting.after]} />
          {isLoaded(photo) && <MethodPhoto theme={theme} photo={photo} />}
        </div>
      </Section>
      <Section paper="afterCream">
        <Columns title={note.title}>
          <Paragraphs text={withFirstMeeting(note.text, firstMeeting)} />
          <TextLink href={pagePaths.prices}>{ui.methods.prices}</TextLink>
        </Columns>
      </Section>
      {others.length > 0 && (
        <div className={styles.others}>
          <Section>
            <h2>{ui.methods.others}</h2>
            <ul role="list" style={{ '--count': others.length } as CSSProperties}>
              {others.map((other) => (
                <li key={other.id}>
                  <Link href={methodPath(other.slug)}>
                    <OnThread>
                      <MethodDrawing theme={other.theme} />
                    </OnThread>
                    <span className={styles.name}>{typograph(other.title)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </Section>
        </div>
      )}
    </>
  )
}

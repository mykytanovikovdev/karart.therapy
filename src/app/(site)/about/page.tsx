import { notFound } from 'next/navigation'

import { Columns } from '@/components/page/Columns'
import { DashList } from '@/components/page/DashList'
import { Invitation } from '@/components/page/Invitation'
import { Opening } from '@/components/page/Opening'
import { Paragraphs } from '@/components/page/Paragraphs'
import { Picture } from '@/components/page/Picture'
import { Section } from '@/components/page/Section'
import { Statement } from '@/components/page/Statement'
import { TextLink } from '@/components/page/TextLink'
import { Breadcrumbs } from '@/components/site/Breadcrumbs'
import { ButtonLink } from '@/components/site/ButtonLink'
import { JsonLd } from '@/components/site/JsonLd'
import { onDesktop } from '@/components/site/media'
import { TornPhoto } from '@/components/site/TornPhoto'
import { ui } from '@/content/ui.ru'
import { getPage, getSite, isLoaded } from '@/lib/content'
import { pageMetadata } from '@/lib/search/metadata'
import { pagePaths, requestsPath } from '@/lib/paths'
import { profileFacts } from '@/lib/search/structured-data'
import { typograph } from '@/lib/typograph'

import styles from './page.module.scss'

export const generateMetadata = () => pageMetadata('about')

export default async function AboutPage() {
  const [page, site] = await Promise.all([getPage('about'), getSite()])
  if (!page) notFound()

  const { title, lead, photo, approach, education, clients, closing } = page
  const portrait = isLoaded(photo) && (
    <div className={styles.portrait}>
      <TornPhoto
        photo={photo}
        tear="tall"
        sizes={`${onDesktop} 300px, 60vw`}
        isFirst
        className={styles.photo}
      />
      <Picture name="loop" />
    </div>
  )

  return (
    <>
      <Breadcrumbs slug="about" title={title} />
      <JsonLd data={profileFacts(site, page)} />
      <Opening title={title} lead={lead} picture={portrait}>
        <ButtonLink href={pagePaths.booking}>{ui.booking.full}</ButtonLink>
      </Opening>
      <Statement {...approach} />
      <Section paper="cream">
        <h2>{typograph(education.title)}</h2>
        <div className={styles.education}>
          {education.groups.map((group) => (
            <div key={group.id}>
              <h3>{typograph(group.title)}</h3>
              <DashList items={group.items} />
            </div>
          ))}
        </div>
      </Section>
      <Section paper="afterCream">
        <Columns title={clients.title}>
          <Paragraphs text={clients.text} />
          <TextLink href={requestsPath}>{ui.about.requests}</TextLink>
          <TextLink href={pagePaths.rules}>{ui.pages.rules}</TextLink>
        </Columns>
      </Section>
      <Invitation {...closing} />
    </>
  )
}

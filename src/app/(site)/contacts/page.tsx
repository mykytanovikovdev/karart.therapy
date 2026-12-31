import { notFound } from 'next/navigation'

import linenScrap from '@/assets/paper/scrap-linen.webp'
import { Columns } from '@/components/page/Columns'
import { Opening } from '@/components/page/Opening'
import { Paragraphs } from '@/components/page/Paragraphs'
import { Picture } from '@/components/page/Picture'
import { Section } from '@/components/page/Section'
import { TextLink } from '@/components/page/TextLink'
import { Breadcrumbs } from '@/components/site/Breadcrumbs'
import { ButtonLink } from '@/components/site/ButtonLink'
import { JsonLd } from '@/components/site/JsonLd'
import { onTablet } from '@/components/site/media'
import { Scrap } from '@/components/site/Scrap'
import { TornPhoto } from '@/components/site/TornPhoto'
import { ui } from '@/content/ui.ru'
import { getPage, getSite, isLoaded } from '@/lib/content'
import { pageMetadata } from '@/lib/search/metadata'
import { formatHours } from '@/lib/opening-hours'
import { pagePaths } from '@/lib/paths'
import { contactFacts } from '@/lib/search/structured-data'
import { typograph } from '@/lib/typograph'

import styles from './page.module.scss'

export const generateMetadata = () => pageMetadata('contacts')

export default async function ContactsPage() {
  const [page, site] = await Promise.all([getPage('contacts'), getSite()])
  if (!page) notFound()

  const { title, lead, telegram, instagram, office, hours, online } = page
  const photos = office.photos?.filter(isLoaded) ?? []

  return (
    <>
      <Breadcrumbs slug="contacts" title={title} />
      <JsonLd data={contactFacts(site)} />
      <Opening title={title} lead={lead} picture={<Picture name="pin" />}>
        <ButtonLink href={pagePaths.booking}>{ui.booking.request}</ButtonLink>
      </Opening>
      <Section>
        <Columns title={ui.contacts.write}>
          <ul role="list" className={styles.links}>
            <li>
              <a href={telegram}>Telegram</a>
            </li>
            <li>
              <a href={instagram}>Instagram</a>
            </li>
          </ul>
        </Columns>
      </Section>
      <Section paper="cream">
        <Columns title={office.title}>
          <address className={styles.address}>
            {office.city},
            <br />
            {typograph(office.street)}
          </address>
          <p className={styles.hours}>{typograph(formatHours(hours))}</p>
          {office.directions && <Paragraphs text={office.directions} />}
          <TextLink href={office.map}>{ui.contacts.map}</TextLink>
        </Columns>
        {photos.length > 0 && (
          <div className={styles.photos}>
            <Scrap image={linenScrap} isLazy className={styles.scrap} />
            {photos.map((photo, index) => (
              <TornPhoto
                key={photo.id}
                photo={photo}
                tear={index === 0 ? 'wide-1' : 'wide-2'}
                sizes={`${onTablet} min(50vw, 600px), 100vw`}
              />
            ))}
          </div>
        )}
      </Section>
      <Section paper="afterCream">
        <Columns title={online.title}>
          <Paragraphs text={online.text} />
        </Columns>
      </Section>
    </>
  )
}

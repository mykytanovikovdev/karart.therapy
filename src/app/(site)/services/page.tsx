import { notFound } from 'next/navigation'

import { Columns } from '@/components/page/Columns'
import { DashList } from '@/components/page/DashList'
import { Invitation } from '@/components/page/Invitation'
import { Opening } from '@/components/page/Opening'
import { Paragraphs } from '@/components/page/Paragraphs'
import { Picture } from '@/components/page/Picture'
import { Section } from '@/components/page/Section'
import { ServiceButton } from '@/components/page/ServiceButton'
import { TextLink } from '@/components/page/TextLink'
import { Breadcrumbs } from '@/components/site/Breadcrumbs'
import { ui } from '@/content/ui.ru'
import { getPage, getServices } from '@/lib/content'
import { formatPrice } from '@/lib/first-meeting'
import { toLines } from '@/lib/lines'
import { pageMetadata } from '@/lib/search/metadata'
import { REQUESTS_ID } from '@/lib/paths'
import { typograph } from '@/lib/typograph'

import styles from './page.module.scss'

export const generateMetadata = () => pageMetadata('services-page')

export default async function ServicesPage() {
  const [page, services] = await Promise.all([getPage('services-page'), getServices()])
  if (!page) notFound()

  const { title, lead, help, limits, closing } = page

  return (
    <>
      <Breadcrumbs slug="services-page" title={title} />
      <Opening title={title} lead={lead} picture={<Picture name="brushes" />}>
        <TextLink href={`#${REQUESTS_ID}`}>{ui.services.requests}</TextLink>
      </Opening>
      {services.length > 0 && (
        <Section>
          {services.map((service) => (
            <article key={service.id} className={styles.service}>
              <Columns title={service.title}>
                <p className={styles.facts}>
                  {typograph(
                    [
                      service.duration,
                      ui.services.format[service.format],
                      formatPrice(service),
                    ].join(', '),
                  )}
                </p>
                <Paragraphs text={service.description} />
                {service.suits && (
                  <div className={styles.suits}>
                    <Paragraphs text={service.suits} />
                  </div>
                )}
                <ServiceButton kind={service.kind} />
              </Columns>
            </article>
          ))}
        </Section>
      )}
      <Section paper="cream" id={REQUESTS_ID}>
        <h2>{typograph(help.title)}</h2>
        <ul role="list" className={styles.help}>
          {toLines(help.items).map((item) => (
            <li key={item}>{typograph(item)}</li>
          ))}
        </ul>
      </Section>
      <Section paper="afterCream">
        <Columns title={limits.title}>
          <DashList items={limits.items} />
          <Paragraphs text={limits.text} />
        </Columns>
      </Section>
      <Invitation {...closing} />
    </>
  )
}

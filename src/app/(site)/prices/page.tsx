import { notFound } from 'next/navigation'

import { Columns } from '@/components/page/Columns'
import { Section } from '@/components/page/Section'
import { ServiceButton } from '@/components/page/ServiceButton'
import { Breadcrumbs } from '@/components/site/Breadcrumbs'
import { FormattedText } from '@/components/site/FormattedText'
import { PageIntro } from '@/components/site/PageIntro'
import { ui } from '@/content/ui.ru'
import { getPage, getServices } from '@/lib/content'
import { formatPrice } from '@/lib/first-meeting'
import { pageMetadata } from '@/lib/metadata'
import { hasText } from '@/lib/text-sections'
import { typograph } from '@/lib/typograph'

import styles from './page.module.scss'

export const generateMetadata = () => pageMetadata('prices')

export default async function PricesPage() {
  const [page, services] = await Promise.all([getPage('prices'), getServices()])
  if (!page) notFound()

  const { title, lead, payment, faq } = page
  const groups = [
    {
      name: ui.prices.therapy,
      services: services.filter(({ kind }) => kind !== 'meeting'),
    },
    {
      name: ui.prices.meetings,
      services: services.filter(({ kind }) => kind === 'meeting'),
    },
  ].filter((group) => group.services.length > 0)

  return (
    <>
      <Breadcrumbs slug="prices" title={title} />
      <PageIntro title={title} lead={lead} />
      <div className={styles.groups}>
        {groups.map((group) => (
          <section key={group.name}>
            <h2>{group.name}</h2>
            {group.services.map((service) => (
              <article key={service.id} className={styles.service}>
                <div className={styles.about}>
                  <h3>{typograph(service.title)}</h3>
                  <p className={styles.facts}>
                    {typograph(`${service.duration}, ${ui.services.format[service.format]}`)}
                  </p>
                  <p className={styles.summary}>{typograph(service.summary)}</p>
                </div>
                <p className={styles.price}>{typograph(formatPrice(service))}</p>
                <div className={styles.button}>
                  <ServiceButton kind={service.kind} />
                </div>
              </article>
            ))}
          </section>
        ))}
      </div>
      {hasText(payment?.text) && (
        <Section>
          <Columns title={payment.title || ui.prices.payment}>
            <FormattedText content={payment.text} />
          </Columns>
        </Section>
      )}
      <Section paper="cream" isLast>
        <h2>{typograph(faq.title)}</h2>
        <div className={styles.questions}>
          {faq.items.map(({ id, question, answer }) => (
            <details key={id}>
              <summary>{typograph(question)}</summary>
              <div className={styles.answer}>
                <FormattedText content={answer} />
              </div>
            </details>
          ))}
        </div>
      </Section>
    </>
  )
}

import { notFound } from 'next/navigation'

import { Columns } from '@/components/page/Columns'
import { Question } from '@/components/page/Question'
import { Section } from '@/components/page/Section'
import { TextLink } from '@/components/page/TextLink'
import { HangingSheets, Sheet } from '@/components/prices/HangingSheets'
import { Breadcrumbs } from '@/components/site/Breadcrumbs'
import { ButtonLink } from '@/components/site/ButtonLink'
import { FormattedText } from '@/components/site/FormattedText'
import { PageIntro } from '@/components/site/PageIntro'
import { ui } from '@/content/ui.ru'
import { getPage, getServices } from '@/lib/content'
import { pageMetadata } from '@/lib/search/metadata'
import { pagePaths } from '@/lib/paths'
import { hasText } from '@/lib/text-sections'
import { typograph } from '@/lib/typograph'

import styles from './page.module.scss'

export const generateMetadata = () => pageMetadata('prices')

export default async function PricesPage() {
  const [page, services] = await Promise.all([getPage('prices'), getServices()])
  if (!page) notFound()

  const { title, lead, payment, faq } = page
  const therapy = services.filter(({ kind }) => kind !== 'meeting')
  const meetings = services.filter(({ kind }) => kind === 'meeting')

  return (
    <>
      <Breadcrumbs slug="prices" title={title} />
      <PageIntro title={title} lead={lead} isQuiet />
      <HangingSheets>
        {therapy.length > 0 && (
          <Sheet title={ui.prices.therapy} services={therapy}>
            <ButtonLink href={pagePaths.booking}>{ui.services.action.introduction}</ButtonLink>
          </Sheet>
        )}
        {meetings.length > 0 && (
          <Sheet title={ui.prices.meetings} services={meetings}>
            <TextLink href={pagePaths['events-page']}>{ui.services.action.meeting}</TextLink>
          </Sheet>
        )}
      </HangingSheets>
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
            <Question key={id} question={question}>
              <div className={styles.answer}>
                <FormattedText content={answer} />
              </div>
            </Question>
          ))}
        </div>
      </Section>
    </>
  )
}

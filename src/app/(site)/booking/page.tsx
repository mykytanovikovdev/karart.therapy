import { notFound } from 'next/navigation'

import { Envelope } from '@/components/booking/Envelope'
import { RequestForm } from '@/components/booking/RequestForm'
import { Paragraphs } from '@/components/page/Paragraphs'
import { TextLink } from '@/components/page/TextLink'
import { Breadcrumbs } from '@/components/site/Breadcrumbs'
import { ui } from '@/content/ui.ru'
import { getFirstMeeting, getPage, getSite } from '@/lib/content'
import { withFirstMeeting } from '@/lib/first-meeting'
import { pageMetadata } from '@/lib/metadata'
import { pagePaths } from '@/lib/paths'
import { typograph } from '@/lib/typograph'

import styles from './page.module.scss'

export const generateMetadata = () => pageMetadata('booking')

export default async function BookingPage() {
  const [page, firstMeeting, { contacts }] = await Promise.all([
    getPage('booking'),
    getFirstMeeting(),
    getSite(),
  ])
  if (!page) notFound()

  const { title, lead, meeting, thanks } = page

  return (
    <>
      <Breadcrumbs slug="booking" title={title} />
      <div className={styles.columns}>
        <RequestForm
          telegram={contacts?.telegram}
          introduction={
            <div className={styles.words}>
              <h1>{typograph(title)}</h1>
              <p className={styles.lead}>{typograph(lead)}</p>
              <div className={styles.meeting}>
                <p className={styles.facts}>
                  {typograph(withFirstMeeting(meeting.title, firstMeeting))}
                </p>
                <Paragraphs text={meeting.text} />
              </div>
            </div>
          }
          thanks={
            <>
              <div className={styles.words}>
                <h1>{typograph(thanks.title)}</h1>
                <div className={styles.lead}>
                  <Paragraphs text={thanks.text} />
                </div>
              </div>
              <div className={styles.done}>
                <Envelope />
                <TextLink href={pagePaths.home}>{ui.booking.home}</TextLink>
              </div>
            </>
          }
        />
      </div>
    </>
  )
}

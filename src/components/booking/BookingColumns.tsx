import type { ReactNode } from 'react'

import { Paragraphs } from '@/components/page/Paragraphs'
import { TextLink } from '@/components/page/TextLink'
import { ui } from '@/content/ui.ru'
import { getSite } from '@/lib/content'
import { pagePaths } from '@/lib/paths'
import { typograph } from '@/lib/typograph'
import type { BookingPage } from '@/payload-types'

import styles from './BookingColumns.module.scss'
import { Envelope } from './Envelope'
import { RequestForm } from './RequestForm'

interface BookingColumnsProps {
  page: BookingPage
  title: string
  /** What a person books, in a few words. */
  subject: string
  /** Without it the request is about the first meeting. */
  eventId?: number
  children: ReactNode
}

export async function BookingColumns({
  page: { lead, thanks },
  title,
  subject,
  eventId,
  children,
}: BookingColumnsProps) {
  const { contacts } = await getSite()

  return (
    <div className={styles.columns}>
      <RequestForm
        telegram={contacts?.telegram}
        eventId={eventId}
        introduction={
          <div className={styles.words}>
            <h1>{typograph(title)}</h1>
            <p className={styles.lead}>{typograph(lead)}</p>
            <div className={styles.meeting}>
              <p className={styles.subject}>{typograph(subject)}</p>
              {children}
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
  )
}

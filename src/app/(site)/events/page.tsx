import Link from 'next/link'
import { notFound } from 'next/navigation'

import { Invitation } from '@/components/page/Invitation'
import { Paragraphs } from '@/components/page/Paragraphs'
import { Section } from '@/components/page/Section'
import { TextLink } from '@/components/page/TextLink'
import { Breadcrumbs } from '@/components/site/Breadcrumbs'
import { ButtonLink } from '@/components/site/ButtonLink'
import { onDesktop } from '@/components/site/media'
import { PageIntro } from '@/components/site/PageIntro'
import { TornPhoto } from '@/components/site/TornPhoto'
import { ui } from '@/content/ui.ru'
import { getPage, getSite, getUpcomingEvents, isLoaded } from '@/lib/content'
import { eventPlace, isBookable } from '@/lib/events/booking'
import { formatEventDay, formatEventTime } from '@/lib/events/date'
import { hasStory } from '@/lib/events/story'
import { pageMetadata } from '@/lib/search/metadata'
import { eventBookingPath, eventPath } from '@/lib/paths'
import { typograph } from '@/lib/typograph'

import styles from './page.module.scss'

export const generateMetadata = () => pageMetadata('events-page')

export default async function EventsPage() {
  const [page, events, { contacts }] = await Promise.all([
    getPage('events-page'),
    getUpcomingEvents(),
    getSite(),
  ])
  if (!page) notFound()

  const { title, lead, empty, follow } = page

  return (
    <>
      <Breadcrumbs slug="events-page" title={title} />
      <PageIntro title={title} lead={lead} />
      {events.length > 0 ? (
        <ol role="list" className={styles.events}>
          {events.map((event, index) => {
            const place = eventPlace(event, contacts)
            const story = hasStory(event) && eventPath(event.id)
            return (
              <li key={event.id} className={story ? styles.linked : undefined}>
                <Knot />
                <article>
                  <p className={styles.day}>
                    <time dateTime={event.startsAt}>{typograph(formatEventDay(event))}</time>
                  </p>
                  {isLoaded(event.cover) && (
                    <TornPhoto
                      photo={event.cover}
                      tear="wide-1"
                      isFirst={index === 0}
                      sizes={`${onDesktop} 300px, 78vw`}
                      className={styles.cover}
                    />
                  )}
                  <div className={styles.about}>
                    <h2>
                      {story ? (
                        <Link href={story} className={styles.whole}>
                          {typograph(event.title)}
                        </Link>
                      ) : (
                        typograph(event.title)
                      )}
                    </h2>
                    <p className={styles.facts}>
                      {typograph(`${formatEventTime(event)}, ${ui.events.price(event.price)}`)}
                      {place && <span>{typograph(place)}</span>}
                    </p>
                    <Paragraphs text={event.text} />
                    <div className={styles.buttons}>
                      {isBookable(event) && (
                        <ButtonLink href={eventBookingPath(event.id)}>
                          {ui.booking.short}
                        </ButtonLink>
                      )}
                      {story && (
                        <TextLink href={story} label={ui.events.moreAbout(event.title)}>
                          {ui.events.more}
                        </TextLink>
                      )}
                    </div>
                  </div>
                </article>
              </li>
            )
          })}
        </ol>
      ) : (
        <Invitation {...empty} />
      )}
      <Section paper="cream" isLast>
        <div className={styles.follow}>
          <h2>{typograph(follow.title)}</h2>
          <p>{typograph(follow.text)}</p>
          {contacts && (
            <div className={styles.links}>
              {contacts.telegramGroup && (
                <TextLink href={contacts.telegramGroup}>{ui.contacts.telegramGroup}</TextLink>
              )}
              <TextLink href={contacts.instagram}>Instagram</TextLink>
            </div>
          )}
        </div>
      </Section>
    </>
  )
}

/** The thread is tied where a date is. The first line clears the place for it. */
const Knot = () => (
  <svg viewBox="0 0 36 40" className={styles.knot} aria-hidden>
    {[styles.gap, styles.line].map((className) => (
      <path
        key={className}
        d="M18 0C18 12 6 9 6 20s12 14 18 8 6-18-4-18S6 24 18 40"
        className={className}
      />
    ))}
  </svg>
)

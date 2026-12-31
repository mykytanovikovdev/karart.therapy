import { notFound } from 'next/navigation'

import scrap from '@/assets/paper/scrap-latte.webp'
import { Article } from '@/components/event/Article'
import { Opening } from '@/components/page/Opening'
import { TextLink } from '@/components/page/TextLink'
import { PhotoLink } from '@/components/photo/PhotoLink'
import { Breadcrumbs } from '@/components/site/Breadcrumbs'
import { ButtonLink } from '@/components/site/ButtonLink'
import { onDesktop } from '@/components/site/media'
import { Scrap } from '@/components/site/Scrap'
import { TornPhoto } from '@/components/site/TornPhoto'
import { ui } from '@/content/ui.ru'
import { getEvent, getPage, getSite, isLoaded } from '@/lib/content'
import { eventPlace, isBookable, isOver } from '@/lib/events/booking'
import { formatEventDay, formatEventTime } from '@/lib/events/date'
import { hasStory } from '@/lib/events/story'
import { eventMetadata } from '@/lib/search/metadata'
import { eventBookingPath, eventPath, pagePaths } from '@/lib/paths'
import { viewedPhoto } from '@/lib/photo'
import { typograph } from '@/lib/typograph'

import styles from './page.module.scss'

/** Rendered and stored on the first visit: events appear between builds. */
export const generateStaticParams = () => []

export const generateMetadata = async ({ params }: PageProps<'/events/[event]'>) =>
  eventMetadata((await params).event)

export default async function EventPage({ params }: PageProps<'/events/[event]'>) {
  const { event: id } = await params
  const [page, event, { contacts }] = await Promise.all([
    getPage('events-page'),
    getEvent(id),
    getSite(),
  ])
  if (!page || !event || !hasStory(event)) notFound()

  const { title, text, cover, story } = event
  const { invitation, next } = ui.events
  const day = formatEventDay(event)
  const time = `${formatEventTime(event)}, ${ui.events.price(event.price)}`
  const place = eventPlace(event, contacts)
  const canBook = isBookable(event)

  return (
    <>
      <Breadcrumbs
        slug="events-page"
        title={page.title}
        entry={{ title, href: eventPath(event.id) }}
      />
      <Opening
        parent={{ href: pagePaths['events-page'], label: ui.events.all }}
        title={title}
        lead={text}
        picture={
          isLoaded(cover) && (
            <div className={styles.cover}>
              <Scrap image={scrap} />
              <TornPhoto
                photo={cover}
                tear="upright-1"
                sizes={`${onDesktop} 440px, 78vw`}
                isFirst
              />
              <PhotoLink photos={viewedPhoto(cover)} />
            </div>
          )
        }
      >
        <p className={styles.facts}>
          <time dateTime={event.startsAt}>{typograph(day)}</time>
          <span>{typograph(time)}</span>
          {place && <span>{typograph(place)}</span>}
        </p>
        {canBook && <ButtonLink href={eventBookingPath(event.id)}>{ui.booking.short}</ButtonLink>}
        {isOver(event) && <p className={styles.over}>{ui.events.over}</p>}
      </Opening>
      <Article story={story} />
      <section className={styles.end}>
        {canBook ? (
          <>
            <h2>{typograph(invitation(day))}</h2>
            <p className={styles.facts}>
              <span>{typograph(time)}</span>
              {place && <span>{typograph(place)}</span>}
            </p>
            <ButtonLink href={eventBookingPath(event.id)}>{ui.events.book}</ButtonLink>
          </>
        ) : (
          <>
            <h2>{next.title}</h2>
            <p>{typograph(next.text)}</p>
            <TextLink href={pagePaths['events-page']}>{next.link}</TextLink>
          </>
        )}
      </section>
    </>
  )
}

import { notFound } from 'next/navigation'

import { BookingColumns } from '@/components/booking/BookingColumns'
import { ui } from '@/content/ui.ru'
import { getBookableEvent, getPage, getSite } from '@/lib/content'
import { eventPlace, formatEventDate } from '@/lib/events/booking'
import { bookingMetadata } from '@/lib/search/metadata'
import { typograph } from '@/lib/typograph'

/** Rendered and stored on the first visit: events appear and end between builds. */
export const generateStaticParams = () => []

export const generateMetadata = async ({ params }: PageProps<'/booking/[event]'>) =>
  bookingMetadata((await params).event)

export default async function EventBookingPage({ params }: PageProps<'/booking/[event]'>) {
  const { event: id } = await params
  const [page, event, { contacts }] = await Promise.all([
    getPage('booking'),
    getBookableEvent(id),
    getSite(),
  ])
  if (!page || !event) notFound()

  const place = eventPlace(event, contacts)

  return (
    <BookingColumns
      page={page}
      title={ui.booking.event.title}
      subject={event.title}
      eventId={event.id}
    >
      <p>{typograph(`${formatEventDate(event)}, ${ui.events.price(event.price)}`)}</p>
      {place && <p>{typograph(place)}</p>}
    </BookingColumns>
  )
}

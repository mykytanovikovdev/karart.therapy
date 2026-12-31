import { notFound } from 'next/navigation'

import { BookingColumns } from '@/components/booking/BookingColumns'
import { Paragraphs } from '@/components/page/Paragraphs'
import { Breadcrumbs } from '@/components/site/Breadcrumbs'
import { getFirstMeeting, getPage } from '@/lib/content'
import { withFirstMeeting } from '@/lib/first-meeting'
import { pageMetadata } from '@/lib/search/metadata'

export const generateMetadata = () => pageMetadata('booking')

export default async function BookingPage() {
  const [page, firstMeeting] = await Promise.all([getPage('booking'), getFirstMeeting()])
  if (!page) notFound()

  const { title, meeting } = page

  return (
    <>
      <Breadcrumbs slug="booking" title={title} />
      <BookingColumns
        page={page}
        title={title}
        subject={withFirstMeeting(meeting.title, firstMeeting)}
      >
        <Paragraphs text={meeting.text} />
      </BookingColumns>
    </>
  )
}

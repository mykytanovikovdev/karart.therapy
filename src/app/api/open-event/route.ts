import config from '@payload-config'
import { redirect } from 'next/navigation'
import type { NextRequest } from 'next/server'
import { getPayload } from 'payload'

import { eventWithId } from '@/lib/events/booking'
import { hasStory } from '@/lib/events/story'
import { eventPath, pagePaths } from '@/lib/paths'

/** From the admin panel to the page of an event, or to the list when visitors have no such page. */
export async function GET(request: NextRequest): Promise<Response> {
  const where = eventWithId(request.nextUrl.searchParams.get('id') ?? '')
  if (!where) redirect(pagePaths['events-page'])

  const payload = await getPayload({ config })
  const { docs } = await payload.find({
    collection: 'events',
    where,
    depth: 0,
    limit: 1,
    pagination: false,
    select: { story: true },
    overrideAccess: false,
  })
  redirect(docs[0] && hasStory(docs[0]) ? eventPath(docs[0].id) : pagePaths['events-page'])
}

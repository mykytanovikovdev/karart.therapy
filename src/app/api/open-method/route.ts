import config from '@payload-config'
import { redirect } from 'next/navigation'
import type { NextRequest } from 'next/server'
import { getPayload } from 'payload'

import { methodPath, pagePaths } from '@/lib/paths'

/** The way back from edit-method. A direction that visitors do not see yet leads to the list of them. */
export async function GET(request: NextRequest): Promise<Response> {
  const id = Number(request.nextUrl.searchParams.get('id'))
  const payload = await getPayload({ config })
  const { docs } = await payload.find({
    collection: 'methods',
    where: { id: { equals: Number.isSafeInteger(id) ? id : 0 } },
    depth: 0,
    limit: 1,
    pagination: false,
    select: { slug: true },
    overrideAccess: false,
  })
  redirect(docs[0] ? methodPath(docs[0].slug) : pagePaths['methods-page'])
}

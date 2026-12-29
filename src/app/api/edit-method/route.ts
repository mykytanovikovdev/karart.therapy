import config from '@payload-config'
import { redirect } from 'next/navigation'
import type { NextRequest } from 'next/server'
import { getPayload } from 'payload'

/** The site knows a direction by its address, and the admin panel by its number. */
export async function GET(request: NextRequest): Promise<Response> {
  const payload = await getPayload({ config })
  const { user } = await payload.auth({ headers: request.headers })
  const { docs } = await payload.find({
    collection: 'methods',
    where: { slug: { equals: request.nextUrl.searchParams.get('slug') ?? '' } },
    draft: true,
    depth: 0,
    limit: 1,
    pagination: false,
    select: {},
    overrideAccess: false,
    user,
  })
  redirect(['/admin/collections/methods', ...docs.map(({ id }) => id)].join('/'))
}

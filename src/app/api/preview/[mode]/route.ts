import { draftMode } from 'next/headers'
import { redirect } from 'next/navigation'
import type { NextRequest } from 'next/server'

/** Only pages of this site: the address comes from a link that anybody can make. */
const SITE_PATH = /^\/([a-z\d-]+(\/[a-z\d-]+)*)?$/

/** Turns the preview of drafts on or off and opens the page. The guard lets no visitor in. */
export async function GET(
  request: NextRequest,
  { params }: RouteContext<'/api/preview/[mode]'>,
): Promise<Response> {
  const { mode } = await params
  const path = request.nextUrl.searchParams.get('path') ?? ''
  if (!SITE_PATH.test(path)) return new Response('Bad request.', { status: 400 })

  const draft = await draftMode()
  if (mode === 'on') draft.enable()
  else draft.disable()
  redirect(path)
}

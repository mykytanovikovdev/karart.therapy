import { revalidatePath } from 'next/cache'

import { pagePaths } from '@/lib/paths'

/** For the scheduled handler of worker.ts. The guard lets no visitor in. */
export function POST(): Response {
  revalidatePath(pagePaths['events-page'])
  return new Response(null, { status: 204 })
}

import { revalidateSite } from '@/lib/revalidate'

/** For the scheduled handler of worker.ts. The guard lets nobody in from outside, with an account or without. */
export function POST(): Response {
  revalidateSite()
  return new Response(null, { status: 204 })
}

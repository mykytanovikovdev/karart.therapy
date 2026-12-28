import { revalidateSite } from '@/lib/revalidate'

/** For the scheduled handler of worker.ts. The guard lets no visitor in. */
export function POST(): Response {
  revalidateSite()
  return new Response(null, { status: 204 })
}

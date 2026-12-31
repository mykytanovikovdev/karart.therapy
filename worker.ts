// Exists only after a build, so @ts-expect-error would fail before it.
// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore
import application from './.open-next/worker.js'
import { backUp } from './src/lib/backup/backup'
import { deleteExpiredRequests } from './src/lib/requests/delete-expired'
import { leadToMainAddress } from './src/lib/main-address'
import { notifyAboutRest, remindAboutWaiting } from './src/lib/requests/notifications'
import { hasAccount } from './src/security/accounts'
import { getAccessIdentity, withAccessCookie } from './src/security/cloudflare-access'
import { guard } from './src/security/guard'
import { limitMissingPages } from './src/security/missing-pages'

const app = application as Required<Pick<ExportedHandler<CloudflareEnv>, 'fetch'>>

/** Events that are over leave the site, see also docs/page-cache.md. Goes to the application around the guard. */
async function renewSite(env: CloudflareEnv, ctx: ExecutionContext): Promise<void> {
  const request = new Request(new URL('/api/renew-site', env.SERVER_URL), { method: 'POST' })
  const { status } = await app.fetch(request as Parameters<typeof app.fetch>[0], env, ctx)
  if (status !== 204) throw new Error(`The site was not renewed: ${status}`)
}

/** By the schedules of wrangler.jsonc. */
const tasks: Record<string, (env: CloudflareEnv, ctx: ExecutionContext) => Promise<void>[]> = {
  '0 1 * * *': (env, ctx) => [deleteExpiredRequests(env.D1), renewSite(env, ctx)],
  '30 1 * * *': (env) => [backUp(env)],
  '*/15 * * * *': ({ D1 }) => [notifyAboutRest(D1), remindAboutWaiting(D1)],
}

const worker: ExportedHandler<CloudflareEnv> = {
  async fetch(request, env, ctx) {
    const redirect = leadToMainAddress(request.url, env.SERVER_URL)
    if (redirect) return redirect

    const isSignedIn = async (headers: Headers) => (await getAccessIdentity(headers)) !== undefined
    const refusal = await guard(request, {
      isSignedIn: () => isSignedIn(request.headers),
      hasAccount: () => hasAccount(env.D1, request.headers),
    })
    if (refusal) return refusal

    const answer = limitMissingPages({
      request,
      limiter: env.MISSING_PAGES_LIMITER,
      isSignedIn: () => isSignedIn(withAccessCookie(request.headers)),
      open: async () => app.fetch(request, env, ctx),
    })
    // Somebody who hangs up in the middle is counted, too.
    ctx.waitUntil(answer)
    return answer
  },
  async scheduled({ cron }, env, ctx) {
    const start = tasks[cron]
    if (!start) throw new Error(`Nothing to do on the schedule ${cron}`)
    // One failure must not stop the other task half-way.
    const results = await Promise.allSettled(start(env, ctx))
    const failures = results.flatMap((result) =>
      result.status === 'rejected' ? [result.reason as unknown] : [],
    )
    if (failures.length > 0) throw new AggregateError(failures, `The tasks of ${cron} failed.`)
  },
}

export default worker

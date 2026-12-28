// Exists only after a build, so @ts-expect-error would fail before it.
// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore
import application from './.open-next/worker.js'
import { deleteExpiredRequests } from './src/lib/delete-expired-requests'
import { getAccessEmail } from './src/security/cloudflare-access'
import { guard } from './src/security/guard'

const app = application as Required<Pick<ExportedHandler<CloudflareEnv>, 'fetch'>>

/** Events that are over leave the site, see also docs/page-cache.md. Goes to the application around the guard. */
async function renewSite(env: CloudflareEnv, ctx: ExecutionContext): Promise<void> {
  const request = new Request(new URL('/api/renew-site', env.SERVER_URL), { method: 'POST' })
  const { status } = await app.fetch(request as Parameters<typeof app.fetch>[0], env, ctx)
  if (status !== 204) throw new Error(`The site was not renewed: ${status}`)
}

const worker: ExportedHandler<CloudflareEnv> = {
  async fetch(request, env, ctx) {
    const isSignedIn = async () => (await getAccessEmail(request.headers)) !== undefined
    return (await guard(request, isSignedIn)) ?? app.fetch(request, env, ctx)
  },
  async scheduled(_controller, env, ctx) {
    // One failure must not stop the other task half-way.
    const results = await Promise.allSettled([deleteExpiredRequests(env.D1), renewSite(env, ctx)])
    const failures = results.flatMap((result) =>
      result.status === 'rejected' ? [result.reason as unknown] : [],
    )
    if (failures.length > 0) throw new AggregateError(failures, 'The nightly tasks failed.')
  },
}

export default worker

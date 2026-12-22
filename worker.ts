// Entry point of the Worker: every request that is not a static file passes the guard first.
// The file exists only after `opennextjs-cloudflare build`, so an expected error would come and go.
// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore
import application from './.open-next/worker.js'
import { guard } from './src/security/guard'

const app = application as Required<Pick<ExportedHandler<CloudflareEnv>, 'fetch'>>

const worker: ExportedHandler<CloudflareEnv> = {
  async fetch(request, env, ctx) {
    const rejection = await guard(request, {
      payloadSecret: env.PAYLOAD_SECRET,
      allowAuthAttempt: async (key) => (await env.AUTH_RATE_LIMITER.limit({ key })).success,
      allowAdminRequest: async (key) => (await env.ADMIN_RATE_LIMITER.limit({ key })).success,
    })
    return rejection ?? app.fetch(request, env, ctx)
  },
}

export default worker

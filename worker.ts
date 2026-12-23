// Exists only after a build, so @ts-expect-error would fail before it.
// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore
import application from './.open-next/worker.js'
import { getAccessEmail } from './src/security/cloudflare-access'
import { guard } from './src/security/guard'

const app = application as Required<Pick<ExportedHandler<CloudflareEnv>, 'fetch'>>

const worker: ExportedHandler<CloudflareEnv> = {
  async fetch(request, env, ctx) {
    const isSignedIn = async () => (await getAccessEmail(request.headers)) !== undefined
    return (await guard(request, isSignedIn)) ?? app.fetch(request, env, ctx)
  },
}

export default worker

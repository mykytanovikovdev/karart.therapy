import path from 'node:path'

import { getCloudflareContext, type CloudflareContext } from '@opennextjs/cloudflare'
import type { GetPlatformProxyOptions } from 'wrangler'

// Next.js renders pages in child processes, so neither argv nor NODE_ENV tells a build from a Worker.
const isWorker = globalThis.navigator?.userAgent === 'Cloudflare-Workers'

/** Local data, unless `pnpm live` asked for live data: see docs/deployment.md. */
async function getNodeContext(): Promise<CloudflareContext> {
  const isLive = process.env.REMOTE_BINDINGS === 'true'
  const options: GetPlatformProxyOptions = {
    remoteBindings: isLive,
    configPath: isLive ? path.join('.wrangler', 'live.json') : undefined,
    persist: process.env.LOCAL_STATE_DIR ? { path: process.env.LOCAL_STATE_DIR } : true,
  }

  // Minifiers evaluate simpler forms of this name, and then wrangler ends up in the Worker.
  const wranglerModule = '__wrangler'.replaceAll('_', '')
  const { getPlatformProxy } = (await import(
    /* webpackIgnore: true */ /* turbopackIgnore: true */ wranglerModule
  )) as typeof import('wrangler')

  return (await getPlatformProxy(options)) as unknown as CloudflareContext
}

/** Cloudflare bindings (D1, R2) in every environment the config is loaded in. */
export function getCloudflare(): Promise<CloudflareContext> {
  return isWorker ? getCloudflareContext({ async: true }) : getNodeContext()
}

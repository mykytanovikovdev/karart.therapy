import fs from 'node:fs'
import path from 'node:path'

import { getCloudflareContext, type CloudflareContext } from '@opennextjs/cloudflare'
import type { GetPlatformProxyOptions } from 'wrangler'

const isProduction = process.env.NODE_ENV === 'production'

/** True when Node runs the Payload or Next.js CLI, i.e. outside a deployed Worker. */
function isCli(): boolean {
  const cliEntries = [path.join('payload', 'bin.js'), path.join('next', 'dist', 'bin', 'next')]

  return process.argv.some((arg) => {
    try {
      const file = fs.realpathSync(arg)
      return cliEntries.some((entry) => file.endsWith(entry))
    } catch {
      return false
    }
  })
}

/**
 * Bindings for code that runs in Node: dev server, build, migrations, tests.
 *
 * Everything is local by default. The live database and files are used only when
 * REMOTE_BINDINGS=true is set explicitly (`pnpm live`, which also writes live.json), so a build or a test can never touch them by accident.
 */
async function getLocalContext(): Promise<CloudflareContext> {
  const isLive = process.env.REMOTE_BINDINGS === 'true'
  const options: GetPlatformProxyOptions = {
    remoteBindings: isLive,
    configPath: isLive ? path.join('.wrangler', 'live.json') : undefined,
    persist: process.env.LOCAL_STATE_DIR ? { path: process.env.LOCAL_STATE_DIR } : true,
  }

  // wrangler must stay out of the Worker: bundled, it adds 10 MB and breaks the deploy.
  // The name is built at run time in a way minifiers do not evaluate. They do fold simpler
  // forms such as ['wran', 'gler'].join(''), and then the bundler follows the import.
  const wranglerModule = '__wrangler'.replaceAll('_', '')
  const { getPlatformProxy } = (await import(
    /* webpackIgnore: true */ /* turbopackIgnore: true */ wranglerModule
  )) as typeof import('wrangler')

  return (await getPlatformProxy(options)) as unknown as CloudflareContext
}

/** Cloudflare bindings (D1, R2) in every environment the config is loaded in. */
export function getCloudflare(): Promise<CloudflareContext> {
  return isCli() || !isProduction ? getLocalContext() : getCloudflareContext({ async: true })
}

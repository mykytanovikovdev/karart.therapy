import { execFileSync } from 'node:child_process'
import { rmSync } from 'node:fs'

/**
 * Creates an empty database for a test run and applies every migration to it.
 * Each suite has its own folder, so tests never see or change the development data.
 */
export function prepareDatabase(stateDir: string, secret: string): void {
  rmSync(stateDir, { recursive: true, force: true })
  execFileSync('pnpm', ['migrate'], {
    env: { ...process.env, LOCAL_STATE_DIR: stateDir, PAYLOAD_SECRET: secret },
    stdio: ['ignore', 'ignore', 'inherit'],
  })
}

import { execFileSync } from 'node:child_process'
import { rmSync } from 'node:fs'

import { environment } from './environment'

export default function createDatabase(): void {
  rmSync(environment.LOCAL_STATE_DIR, { recursive: true, force: true })
  execFileSync('pnpm', ['migrate'], {
    env: { ...process.env, ...environment },
    stdio: ['ignore', 'ignore', 'inherit'],
  })
}

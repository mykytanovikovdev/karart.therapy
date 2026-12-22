// Deploys the site. Runs in Cloudflare Workers Builds after a merge to main.
import { execFileSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import path from 'node:path'

const root = path.join(import.meta.dirname, '..')
const { WORKERS_CI, WORKERS_CI_BRANCH } = process.env

// OpenNext copies the values from .env into the Worker, so a developer's machine is not a place to
// deploy from.
if (WORKERS_CI !== '1' || existsSync(path.join(root, '.env'))) {
  console.error('Deploys run only in Cloudflare Workers Builds. See docs/deployment.md')
  process.exit(1)
}
if (WORKERS_CI_BRANCH !== 'main') {
  console.error(`Only main is deployed, this is "${WORKERS_CI_BRANCH}"`)
  process.exit(1)
}

// Payload does not start without a secret. The real one exists only in the running Worker.
const env = { ...process.env, PAYLOAD_SECRET: 'build-only' }
const run = (...args) => execFileSync('pnpm', args, { cwd: root, env, stdio: 'inherit' })

// Every step throws when it fails, and the version that is already live keeps working.
console.log('The state of the database before this deploy, for a possible rollback:')
run('exec', 'wrangler', 'd1', 'time-travel', 'info', 'karart-therapy')
run('live', 'pnpm', 'migrate')
run('live', 'pnpm', 'exec', 'opennextjs-cloudflare', 'build')
run('exec', 'opennextjs-cloudflare', 'deploy')

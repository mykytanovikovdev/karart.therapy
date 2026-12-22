// Runs a command against the live database and files, see docs/deployment.md.
import { spawnSync } from 'node:child_process'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'

import ts from 'typescript'

const root = path.join(import.meta.dirname, '..')
const source = path.join(root, 'wrangler.jsonc')
const { config, error } = ts.parseConfigFileTextToJson(source, readFileSync(source, 'utf8'))
if (error) throw new Error(ts.flattenDiagnosticMessageText(error.messageText, '\n'))

const remote = (bindings) => bindings.map((binding) => ({ ...binding, remote: true }))
mkdirSync(path.join(root, '.wrangler'), { recursive: true })
writeFileSync(
  path.join(root, '.wrangler', 'live.json'),
  JSON.stringify({
    // The session of wrangler uses this name as its address; that of the site is behind Access.
    name: `${config.name}-live-data`,
    compatibility_date: config.compatibility_date,
    compatibility_flags: config.compatibility_flags,
    d1_databases: remote(config.d1_databases),
    r2_buckets: remote(config.r2_buckets),
  }),
)

const [command, ...args] = process.argv.slice(2)
if (!command) throw new Error('Usage: pnpm live <command>')

const { status } = spawnSync(command, args, {
  cwd: root,
  stdio: 'inherit',
  env: { ...process.env, REMOTE_BINDINGS: 'true', SERVER_URL: config.vars.SERVER_URL },
})
process.exit(status ?? 1)

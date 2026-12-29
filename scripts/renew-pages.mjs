// Makes every page of the last build outdated, see docs/page-cache.md. The arguments go to wrangler:
// --remote after a deploy, --local in the tests.
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import path from 'node:path'

const root = path.join(import.meta.dirname, '..')
const buildId = readFileSync(path.join(root, '.open-next', 'assets', 'BUILD_ID'), 'utf8').trim()
if (!/^[\w-]+$/.test(buildId)) throw new Error(`Unexpected build: ${buildId}`)

// The same row that revalidatePath('/', 'layout') writes in the Worker.
const now = Date.now()
const sql = `INSERT INTO revalidations (tag, revalidatedAt, stale, expire) VALUES ('${buildId}/_N_T_/layout', ${now}, ${now}, ${now})`
execFileSync(
  'pnpm',
  [
    'exec',
    'wrangler',
    'd1',
    'execute',
    'NEXT_TAG_CACHE_D1',
    ...process.argv.slice(2),
    '--command',
    sql,
  ],
  { cwd: root, stdio: 'inherit' },
)

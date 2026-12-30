// Fills a new database and a new bucket from the copy outside Cloudflare, see docs/backup.md.
import { mkdirSync, writeFileSync } from 'node:fs'
import path from 'node:path'

import { getPlatformProxy } from 'wrangler'

import { openBackupStorage } from '../src/lib/backup-storage.ts'
import { restoreBackup } from '../src/lib/restore-backup.ts'

const { BACKUP_KEY_ID: id, BACKUP_KEY: secret } = process.env
const [databaseId, bucket, day] = process.argv.slice(2)
if (!id || !secret || !databaseId || !bucket) {
  throw new Error(
    'Usage: BACKUP_KEY_ID=… BACKUP_KEY=… pnpm backup:restore <database id> <bucket> [2026-12-31]',
  )
}

const folder = path.join(import.meta.dirname, '..', '.wrangler')
const configPath = path.join(folder, 'restore.json')
mkdirSync(folder, { recursive: true })
writeFileSync(
  configPath,
  JSON.stringify({
    name: 'restore-backup',
    compatibility_date: '2026-12-15',
    d1_databases: [
      { binding: 'D1', database_name: 'restored', database_id: databaseId, remote: true },
    ],
    r2_buckets: [{ binding: 'R2', bucket_name: bucket, remote: true }],
  }),
)

const { env, dispose } = await getPlatformProxy<Pick<CloudflareEnv, 'D1' | 'R2'>>({
  configPath,
  persist: false,
})
try {
  const { createdAt, files, missing } = await restoreBackup(
    await openBackupStorage({ id, secret }),
    env,
    day,
  )
  console.log(`Restored the copy of ${createdAt} with ${files} files`)
  if (missing.length > 0) console.error(`Not in the copy: ${missing.join(', ')}`)
} finally {
  await dispose()
}

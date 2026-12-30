// Prepares the storage for copies and gives the Worker a key to it, see docs/backup.md.
import { execFileSync } from 'node:child_process'

const BUCKET = 'karart-therapy-backup'
const { BACKBLAZE_KEY_ID, BACKBLAZE_KEY } = process.env
if (!BACKBLAZE_KEY_ID || !BACKBLAZE_KEY) {
  throw new Error('Usage: BACKBLAZE_KEY_ID=… BACKBLAZE_KEY=… node scripts/connect-backup.mjs')
}

async function send(url, authorization, body) {
  const response = await fetch(url, {
    method: body ? 'POST' : 'GET',
    headers: { authorization },
    body: body && JSON.stringify(body),
    signal: AbortSignal.timeout(30_000),
  })
  const answer = await response.json()
  if (!response.ok) throw new Error(`${new URL(url).pathname}: ${answer.code}, ${answer.message}`)
  return answer
}

const { accountId, authorizationToken, apiInfo } = await send(
  'https://api.backblazeb2.com/b2api/v4/b2_authorize_account',
  `Basic ${btoa(`${BACKBLAZE_KEY_ID}:${BACKBLAZE_KEY}`)}`,
)
const { apiUrl, s3ApiUrl } = apiInfo.storageApi
const call = (operation, body) =>
  send(new URL(`/b2api/v4/${operation}`, apiUrl), authorizationToken, { accountId, ...body })

if (!s3ApiUrl.includes('.eu-'))
  throw new Error(`The account keeps data outside the EU: ${s3ApiUrl}`)

const settings = {
  bucketType: 'allPrivate',
  defaultServerSideEncryption: { mode: 'SSE-B2', algorithm: 'AES256' },
  // Files outlive the copies of the database that name them.
  lifecycleRules: [
    { fileNamePrefix: 'database/', daysFromUploadingToHiding: 30, daysFromHidingToDeleting: 30 },
    { fileNamePrefix: 'files/', daysFromUploadingToHiding: null, daysFromHidingToDeleting: 60 },
  ],
}
const { buckets } = await call('b2_list_buckets', { bucketName: BUCKET })
const { bucketId } = buckets[0]
  ? await call('b2_update_bucket', { bucketId: buckets[0].bucketId, ...settings })
  : await call('b2_create_bucket', { bucketName: BUCKET, ...settings })

// Without the right to read or to delete. A key made on the website of Backblaze would have more.
const { applicationKeyId, applicationKey } = await call('b2_create_key', {
  keyName: 'karart-therapy-worker',
  bucketIds: [bucketId],
  capabilities: ['listFiles', 'writeFiles'],
})
execFileSync('pnpm', ['exec', 'wrangler', 'secret', 'bulk', '--name', 'karart-therapy'], {
  input: JSON.stringify({ BACKUP_KEY_ID: applicationKeyId, BACKUP_KEY: applicationKey }),
  stdio: ['pipe', 'inherit', 'inherit'],
})
console.log(`The Worker writes its copies to ${BUCKET}`)

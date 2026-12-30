import { ui } from '../content/ui.ru'

import {
  DATABASE_FOLDER,
  FILES_FOLDER,
  openBackupStorage,
  type BackupStorage,
} from './backup-storage'
import { copyDatabase } from './database-copy'
import { sendMessage } from './telegram'

async function listFiles(bucket: R2Bucket): Promise<R2Object[]> {
  const files: R2Object[] = []
  let cursor: string | undefined
  do {
    const page = await bucket.list({ cursor })
    files.push(...page.objects)
    cursor = page.truncated ? page.cursor : undefined
  } while (cursor)
  return files
}

/** Sends what is new or changed and hides what is deleted. Returns how many files the site has. */
async function copyFiles(bucket: R2Bucket, storage: BackupStorage): Promise<number> {
  const [files, stored] = await Promise.all([listFiles(bucket), storage.list(FILES_FOLDER)])
  // It is rather the bucket that was lost than every photo that was deleted.
  if (files.length === 0 && stored.length > 0) throw new Error('The site has no files any more')

  const checksums = new Map(stored.map(({ fileName, contentMd5 }) => [fileName, contentMd5]))

  for (const { key, etag } of files) {
    const name = FILES_FOLDER + key
    // R2 names a file by its MD5, and Backblaze counts it itself: a spoiled copy is replaced.
    if (checksums.get(name) !== etag) {
      const file = await bucket.get(key)
      // Deleted since the list was made
      if (!file) continue
      await storage.upload(name, await file.arrayBuffer(), file.httpMetadata?.contentType)
    }
    checksums.delete(name)
  }
  for (const name of checksums.keys()) await storage.hide(name)
  return files.length
}

/** The copy of the site outside Cloudflare, see docs/backup.md. */
export async function backUp({ D1, R2 }: Pick<CloudflareEnv, 'D1' | 'R2'>): Promise<void> {
  const { BACKUP_KEY_ID, BACKUP_KEY, BACKUP_AUTHORIZE_URL } = process.env
  // Copies of the site on a computer have no storage.
  if (!BACKUP_KEY_ID || !BACKUP_KEY) return

  const { failed, kept } = ui.notifications.backup
  try {
    const storage = await openBackupStorage({
      id: BACKUP_KEY_ID,
      secret: BACKUP_KEY,
      authorizeUrl: BACKUP_AUTHORIZE_URL,
    })
    const excess = ['readFiles', 'deleteFiles'].filter((name) =>
      storage.capabilities.includes(name),
    )
    if (excess.length > 0) throw new Error(`The key of the Worker must not have ${excess.join()}`)

    const copy = await copyDatabase(D1)
    const files = await copyFiles(R2, storage)
    // The database goes last: where it is, its files are, too.
    const day = copy.createdAt.slice(0, 10)
    const body = new TextEncoder().encode(JSON.stringify(copy))
    await storage.upload(`${DATABASE_FOLDER}${day}.json`, body)
    if (day.endsWith('-01')) await sendMessage({ text: kept(files) })
  } catch (error) {
    await sendMessage({ text: failed })
    throw error
  }
}

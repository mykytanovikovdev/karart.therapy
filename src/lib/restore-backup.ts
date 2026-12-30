import {
  DATABASE_FOLDER,
  FILES_FOLDER,
  type BackupStorage,
  type StoredFile,
} from './backup-storage.ts'
import { restoreDatabase, type DatabaseCopy } from './database-copy.ts'

/** What each name held at that moment, also when it was replaced or deleted later. */
function heldAt(versions: StoredFile[], moment: number): StoredFile[] {
  const newest = new Map<string, StoredFile>()
  for (const version of versions) {
    const { fileName, uploadTimestamp } = version
    if (uploadTimestamp <= moment && !newest.has(fileName)) newest.set(fileName, version)
  }
  return [...newest.values()].filter(({ action }) => action === 'upload')
}

/** The last copy, or that of a day like 2026-12-31. The database and the bucket must be empty. */
export async function restoreBackup(
  storage: BackupStorage,
  { D1, R2 }: Pick<CloudflareEnv, 'D1' | 'R2'>,
  day = '',
): Promise<{ createdAt: string; files: number }> {
  const databases = await storage.listVersions(DATABASE_FOLDER + day)
  const [database] = databases
    .filter(({ action }) => action === 'upload')
    .sort((one, other) => other.uploadTimestamp - one.uploadTimestamp)
  if (!database) throw new Error(`There is no copy ${day}`)
  if ((await R2.list({ limit: 1 })).objects.length > 0) throw new Error('The bucket is not empty')

  const copy = await (await storage.download(database.fileId)).json<DatabaseCopy>()
  await restoreDatabase(D1, copy)

  const files = heldAt(await storage.listVersions(FILES_FOLDER), database.uploadTimestamp)
  for (const { fileId, fileName } of files) {
    const file = await storage.download(fileId)
    const contentType = file.headers.get('content-type') ?? undefined
    await R2.put(fileName.slice(FILES_FOLDER.length), await file.arrayBuffer(), {
      httpMetadata: { contentType },
    })
  }
  return { createdAt: copy.createdAt, files: files.length }
}

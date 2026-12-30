import {
  DATABASE_FOLDER,
  FILES_FOLDER,
  type BackupStorage,
  type StoredFile,
} from './backup-storage.ts'
import { restoreDatabase, type DatabaseCopy } from './database-copy.ts'

/** The newest content of every name at that moment, also when it was replaced or deleted later. */
function contentAt(versions: StoredFile[], moment = Infinity): Map<string, StoredFile> {
  const uploads = versions
    .filter(({ action, uploadTimestamp }) => action === 'upload' && uploadTimestamp <= moment)
    .sort((one, other) => one.uploadTimestamp - other.uploadTimestamp)
  return new Map(uploads.map((version) => [version.fileName, version]))
}

/** The last copy, or that of a day like 2026-12-31. The database and the bucket must be empty. */
export async function restoreBackup(
  storage: BackupStorage,
  { D1, R2 }: Pick<CloudflareEnv, 'D1' | 'R2'>,
  day = '',
): Promise<{ createdAt: string; files: number; missing: string[] }> {
  const databases = contentAt(await storage.listVersions(DATABASE_FOLDER + day))
  const database = [...databases.values()].at(-1)
  if (!database) throw new Error(`There is no copy ${day}`)
  if ((await R2.list({ limit: 1 })).objects.length > 0) throw new Error('The bucket is not empty')

  const { body } = await storage.download(database.fileId)
  const copy = JSON.parse(new TextDecoder().decode(body)) as DatabaseCopy
  await restoreDatabase(D1, copy)

  const names = copy.tables
    .flatMap(({ rows }) => rows)
    .filter(({ filename }) => filename)
    .map(({ prefix, filename }) => [prefix, filename].filter(Boolean).join('/'))
  const files = contentAt(await storage.listVersions(FILES_FOLDER), database.uploadTimestamp)
  const missing: string[] = []
  for (const name of names) {
    const file = files.get(FILES_FOLDER + name)
    if (!file) {
      missing.push(name)
      continue
    }
    const { type, body: content } = await storage.download(file.fileId)
    await R2.put(name, content, { httpMetadata: { contentType: type ?? undefined } })
  }
  return { createdAt: copy.createdAt, files: names.length - missing.length, missing }
}

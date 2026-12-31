export const DATABASE_FOLDER = 'database/'
export const FILES_FOLDER = 'files/'

const AUTHORIZE_URL = 'https://api.backblazeb2.com/b2api/v4/b2_authorize_account'
const TIMEOUT = 60 * 1000
const ATTEMPTS = 3
const PAUSE = 500
const PAGE = 1000

export interface StoredFile {
  action: 'upload' | 'hide'
  fileId: string
  fileName: string
  contentMd5: string | null
  uploadTimestamp: number
}

interface Session {
  authorizationToken: string
  apiInfo: {
    storageApi: {
      apiUrl: string
      downloadUrl: string
      allowed: { buckets?: { id: string }[]; capabilities: string[] }
    }
  }
}

interface Page {
  files: StoredFile[]
  nextFileName: string | null
  nextFileId?: string | null
}

export interface StorageKey {
  id: string
  secret: string
  authorizeUrl?: string
}

export type BackupStorage = Awaited<ReturnType<typeof openBackupStorage>>

async function sha1(body: BufferSource): Promise<string> {
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-1', body))
  return Array.from(digest, (byte) => byte.toString(16).padStart(2, '0')).join('')
}

async function send(url: string | URL, init: RequestInit): Promise<Response> {
  const response = await fetch(url, { ...init, signal: AbortSignal.timeout(TIMEOUT) })
  if (response.ok) return response
  const { code = '' } = await response.json<{ code?: string }>().catch(() => ({ code: '' }))
  throw new Error(`Backblaze refused ${new URL(url).pathname}: ${response.status} ${code}`)
}

/** Backblaze asks to repeat a call after a failure: it is often busy for a moment. */
async function persist<T>(call: () => Promise<T>): Promise<T> {
  for (let attempt = 1; ; attempt += 1) {
    try {
      return await call()
    } catch (error) {
      if (attempt === ATTEMPTS) throw error
      await new Promise((resolve) => setTimeout(resolve, attempt * PAUSE))
    }
  }
}

/** Backblaze B2, https://www.backblaze.com/apidocs. The key opens a single bucket, see docs/backup.md. */
export async function openBackupStorage({ id, secret, authorizeUrl = AUTHORIZE_URL }: StorageKey) {
  const headers = { authorization: `Basic ${btoa(`${id}:${secret}`)}` }
  const session = await persist(() => send(authorizeUrl, { headers }))
  const { authorizationToken: authorization, apiInfo } = await session.json<Session>()
  const { apiUrl, downloadUrl, allowed } = apiInfo.storageApi
  const [bucket, another] = allowed.buckets ?? []
  if (!bucket || another) throw new Error('The key of the backup storage must open one bucket')
  const bucketId = bucket.id

  function get(origin: string, operation: string, query: Record<string, string>) {
    const url = new URL(`/b2api/v4/${operation}`, origin)
    url.search = new URLSearchParams(query).toString()
    return send(url, { headers: { authorization } })
  }

  async function list(operation: string, prefix: string): Promise<StoredFile[]> {
    const files: StoredFile[] = []
    let start: Record<string, string> | undefined = {}
    while (start) {
      const query = { bucketId, prefix, maxFileCount: String(PAGE), ...start }
      const page: Page = await persist(async () => (await get(apiUrl, operation, query)).json())
      files.push(...page.files)
      start = page.nextFileName
        ? {
            startFileName: page.nextFileName,
            ...(page.nextFileId && { startFileId: page.nextFileId }),
          }
        : undefined
    }
    return files
  }

  return {
    capabilities: allowed.capabilities,

    list: (prefix: string) => list('b2_list_file_names', prefix),

    /** With replaced and deleted files, the newest version of a name first. */
    listVersions: (prefix: string) => list('b2_list_file_versions', prefix),

    async upload(name: string, body: BufferSource, type = 'application/json') {
      const headers = {
        'content-type': type,
        'x-bz-file-name': encodeURIComponent(name),
        'x-bz-content-sha1': await sha1(body),
      }
      await persist(async () => {
        // A new address for every attempt: the server behind the old one may be full.
        const target = await get(apiUrl, 'b2_get_upload_url', { bucketId })
        const { uploadUrl, authorizationToken } = await target.json<{
          uploadUrl: string
          authorizationToken: string
        }>()
        const init = { method: 'POST', headers: { ...headers, authorization: authorizationToken } }
        await send(uploadUrl, { ...init, body })
      })
    },

    /** Leaves the earlier versions, which the rules of the bucket delete later. */
    async hide(fileName: string) {
      const init = { method: 'POST', headers: { authorization } }
      const body = JSON.stringify({ bucketId, fileName })
      await persist(() => send(new URL('/b2api/v4/b2_hide_file', apiUrl), { ...init, body }))
    },

    download: (fileId: string) =>
      persist(async () => {
        const response = await get(downloadUrl, 'b2_download_file_by_id', { fileId })
        return { type: response.headers.get('content-type'), body: await response.arrayBuffer() }
      }),
  }
}

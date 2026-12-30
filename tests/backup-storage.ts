import { createHash } from 'node:crypto'

import type { StoredFile } from '../src/lib/backup-storage.ts'

const HOUR = 60 * 60 * 1000

export const key = { id: 'tests-only', secret: 'tests-only' }

/** Plays Backblaze B2: names keep all their versions, and the newest one may say that the file is hidden. */
export function createFakeStorage(origin: string) {
  const versions: (StoredFile & { body: ArrayBuffer; type: string })[] = []
  /** Answers of the next uploads, before they work again. */
  const failures: number[] = []
  let clock = Date.now()

  const add = (fileName: string, action: StoredFile['action'], changes = {}) => {
    versions.unshift({
      fileName,
      action,
      fileId: String(versions.length + 1),
      fileInfo: {},
      uploadTimestamp: (clock += HOUR),
      body: new ArrayBuffer(),
      type: '',
      ...changes,
    })
  }

  const list = (query: URLSearchParams, isWithVersions: boolean) => {
    // Pages of two, so a test with three files needs another page.
    const names = [...new Set(versions.map(({ fileName }) => fileName))]
      .filter((name) => name.startsWith(query.get('prefix') ?? ''))
      .filter((name) => name >= (query.get('startFileName') ?? ''))
      .sort()
    const files = names.slice(0, 2).flatMap((name) => {
      const all = versions.filter(({ fileName }) => fileName === name)
      return isWithVersions ? all : all.slice(0, 1).filter(({ action }) => action === 'upload')
    })
    return { files, nextFileName: names[2] ?? null }
  }

  async function upload(request: Request): Promise<Response> {
    const failure = failures.shift()
    if (failure) return Response.json({ code: 'service_unavailable' }, { status: failure })
    const body = await request.arrayBuffer()
    const { headers } = request
    if (
      headers.get('x-bz-content-sha1') !==
      createHash('sha1').update(new Uint8Array(body)).digest('hex')
    ) {
      return Response.json({ code: 'bad_request' }, { status: 400 })
    }
    const etag = headers.get('x-bz-info-etag')
    add(decodeURIComponent(headers.get('x-bz-file-name') ?? ''), 'upload', {
      body,
      type: headers.get('content-type') ?? '',
      fileInfo: etag ? { etag: decodeURIComponent(etag) } : {},
    })
    return Response.json({})
  }

  async function handle(request: Request): Promise<Response> {
    const { pathname, searchParams } = new URL(request.url)
    const operation = pathname.split('/').at(-1)
    const authorization = request.headers.get('authorization')
    if (operation === 'b2_authorize_account') {
      if (authorization !== `Basic ${btoa(`${key.id}:${key.secret}`)}`) {
        return Response.json({ code: 'unauthorized' }, { status: 401 })
      }
      const allowed = { buckets: [{ id: 'bucket' }] }
      const storageApi = { apiUrl: origin, downloadUrl: origin, allowed }
      return Response.json({ authorizationToken: 'session', apiInfo: { storageApi } })
    }
    if (operation === 'b2_upload_file' && authorization === 'upload') return upload(request)
    if (authorization !== 'session')
      return Response.json({ code: 'bad_auth_token' }, { status: 401 })

    switch (operation) {
      case 'b2_get_upload_url':
        return Response.json({
          uploadUrl: `${origin}/b2api/v4/b2_upload_file`,
          authorizationToken: 'upload',
        })
      case 'b2_list_file_names':
        return Response.json(list(searchParams, false))
      case 'b2_list_file_versions':
        return Response.json(list(searchParams, true))
      case 'b2_hide_file':
        add((await request.json<{ fileName: string }>()).fileName, 'hide')
        return Response.json({})
      case 'b2_download_file_by_id': {
        const file = versions.find(({ fileId }) => fileId === searchParams.get('fileId'))
        return new Response(file?.body, { headers: { 'content-type': file?.type ?? '' } })
      }
      default:
        return Response.json({ code: 'not_found' }, { status: 404 })
    }
  }

  return { versions, failures, handle }
}

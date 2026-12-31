import { createHash } from 'node:crypto'

import type { StoredFile } from '../src/lib/backup/storage.ts'

const HOUR = 60 * 60 * 1000

export const key = { id: 'tests-only', secret: 'tests-only' }

/** Plays Backblaze B2: names keep all their versions, and the newest one may say that the file is hidden. */
export function createFakeStorage(origin: string) {
  const versions: (StoredFile & { body: ArrayBuffer; type: string })[] = []
  /** Answers of the next uploads, before they work again. */
  /** What the operations answer next instead of working. */
  const failures: Record<string, number[]> = {}
  const capabilities = ['listFiles', 'writeFiles']
  const buckets = [{ id: 'bucket' }]
  let clock = Date.now()

  const add = (
    fileName: string,
    action: StoredFile['action'],
    body = new ArrayBuffer(),
    type = '',
  ) => {
    versions.unshift({
      fileName,
      action,
      fileId: String(versions.length + 1),
      contentMd5: createHash('md5').update(new Uint8Array(body)).digest('hex'),
      uploadTimestamp: (clock += HOUR),
      body,
      type,
    })
  }

  /** Two on a page, so a name with several versions is split between pages. */
  const list = (query: URLSearchParams, isWithVersions: boolean) => {
    const all = versions
      .filter(({ fileName }) => fileName.startsWith(query.get('prefix') ?? ''))
      .sort((one, other) =>
        one.fileName < other.fileName ? -1 : one.fileName > other.fileName ? 1 : 0,
      )
    const listed = isWithVersions
      ? all
      : all.filter(
          (version) =>
            version.action === 'upload' &&
            version === all.find(({ fileName }) => fileName === version.fileName),
        )
    const [name, id] = [query.get('startFileName'), query.get('startFileId')]
    const start = name
      ? listed.findIndex(({ fileName, fileId }) => fileName === name && (!id || fileId === id))
      : 0
    const next = listed[start + 2]
    return {
      files: listed.slice(start, start + 2),
      nextFileName: next?.fileName ?? null,
      ...(isWithVersions && { nextFileId: next?.fileId ?? null }),
    }
  }

  async function upload(request: Request): Promise<Response> {
    const body = await request.arrayBuffer()
    const { headers } = request
    if (
      headers.get('x-bz-content-sha1') !==
      createHash('sha1').update(new Uint8Array(body)).digest('hex')
    ) {
      return Response.json({ code: 'bad_request' }, { status: 400 })
    }
    const name = decodeURIComponent(headers.get('x-bz-file-name') ?? '')
    add(name, 'upload', body, headers.get('content-type') ?? '')
    return Response.json({})
  }

  async function handle(request: Request): Promise<Response> {
    const { pathname, searchParams } = new URL(request.url)
    const operation = pathname.split('/').at(-1)
    const authorization = request.headers.get('authorization')
    const failure = failures[operation ?? '']?.shift()
    if (failure) return Response.json({ code: 'service_unavailable' }, { status: failure })
    if (operation === 'b2_authorize_account') {
      if (authorization !== `Basic ${btoa(`${key.id}:${key.secret}`)}`) {
        return Response.json({ code: 'unauthorized' }, { status: 401 })
      }
      const allowed = { buckets, capabilities }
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

  return { versions, failures, capabilities, buckets, handle }
}

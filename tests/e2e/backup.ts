import type { APIRequestContext } from '@playwright/test'

const origin = 'http://localhost:3101'

export const backup = {
  origin,
  authorizeUrl: `${origin}/b2api/v4/b2_authorize_account`,
  filesUrl: `${origin}/copied-files`,
}

/** Names in the storage of copies, the newest first. */
export async function copiedFiles(request: APIRequestContext): Promise<string[]> {
  return (await request.get(backup.filesUrl)).json() as Promise<string[]>
}

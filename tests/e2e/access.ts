import type { APIRequestContext } from '@playwright/test'

export const access = { issuer: 'http://localhost:3101', audience: 'e2e-tests-only' }

/** Headers that Cloudflare Access adds to every request of a person whom it let in. */
export async function accessHeaders(
  request: APIRequestContext,
  email: string,
  audience = access.audience,
): Promise<Record<string, string>> {
  const params = new URLSearchParams({ email, audience })
  const response = await request.get(`${access.issuer}/token?${params}`)
  return { 'cf-access-jwt-assertion': await response.text() }
}

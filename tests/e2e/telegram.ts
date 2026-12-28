import type { APIRequestContext } from '@playwright/test'

export const telegram = {
  token: '1:e2e-tests-only',
  chatId: '42',
  apiUrl: 'http://localhost:3101/telegram',
}

/** What the bot has sent since the start of the tests, as Telegram got it. */
export async function sentMessages(request: APIRequestContext): Promise<{ text: string }[]> {
  return (await request.get(`${telegram.apiUrl}/messages`)).json() as Promise<{ text: string }[]>
}

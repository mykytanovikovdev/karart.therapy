import { afterEach, expect, it, vi } from 'vitest'

afterEach(() => {
  vi.restoreAllMocks()
})

/** The same shape as DrizzleQueryError. */
function failedQuery() {
  const query = 'update "requests" set "message" = ?'
  const params = ['Private\n    at Private']
  const error = new Error(`Failed query: ${query}\nparams: ${params.join()}`, {
    cause: new Error('D1_ERROR: timeout'),
  })
  return Object.assign(error, { query, params })
}

it.each([
  ['inside an entry', { err: failedQuery() }],
  ['alone', failedQuery()],
])('a failed query is logged without its values, %s', async (_name, entry) => {
  const sink = vi.spyOn(console, 'error').mockReturnValue()
  vi.resetModules()
  const { workersLogger } = await import('@/lib/logger')
  workersLogger.error(entry)

  const line = String(sink.mock.calls[0]?.[0])
  expect(line).not.toContain('Private')
  expect(JSON.parse(line)).toMatchObject({
    level: 'error',
    err: {
      message: 'Failed query: update "requests" set "message" = ?',
      cause: { message: 'D1_ERROR: timeout' },
    },
  })
  expect(line).toContain('logger.test.ts')
})

it.each([
  ['as a message', failedQuery().message],
  ['as text in an entry', { msg: failedQuery().message, detail: failedQuery().stack }],
])('values do not get into the log %s', async (_name, entry) => {
  const sink = vi.spyOn(console, 'error').mockReturnValue()
  vi.resetModules()
  const { workersLogger } = await import('@/lib/logger')
  workersLogger.error(entry)

  const line = String(sink.mock.calls[0]?.[0])
  expect(line).toContain('Failed query')
  expect(line).not.toContain('Private')
})

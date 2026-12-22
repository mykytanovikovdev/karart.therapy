/** Playwright creates this account before the tests, integration tests create it themselves. */
export const editor = { email: 'editor@example.com', password: 'made-up-password' }

/** 1x1, transparent */
export const png = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  'base64',
)

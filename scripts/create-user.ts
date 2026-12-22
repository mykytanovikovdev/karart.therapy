/**
 * Creates an admin account: `pnpm user:create`.
 *
 * Asks for the email and password in the terminal. Without a terminal it reads two lines from
 * standard input. The password never appears in command arguments, output or shell history.
 */
import { createInterface } from 'node:readline/promises'
import { Writable } from 'node:stream'

import config from '@payload-config'
import { getPayload } from 'payload'

let muted = false
const output = new Writable({
  write(chunk: Buffer, _encoding, done) {
    if (!muted) process.stdout.write(chunk)
    done()
  },
})
const terminal = createInterface({ input: process.stdin, output, terminal: process.stdin.isTTY })
const lines = terminal[Symbol.asyncIterator]()

async function ask(question: string, secret = false): Promise<string> {
  process.stdout.write(question)
  muted = secret
  const { value } = (await lines.next()) as { value?: string }
  muted = false
  if (secret) process.stdout.write('\n')
  return value?.trim() ?? ''
}

const email = await ask('Email: ')
const password = await ask('Password (at least 14 characters, not shown): ', true)
terminal.close()

const payload = await getPayload({ config })
try {
  await payload.create({ collection: 'users', data: { email, password } })
  console.log(`Account created: ${email}`)
} catch (error) {
  console.error(error instanceof Error ? error.message : error)
  process.exitCode = 1
}
process.exit()

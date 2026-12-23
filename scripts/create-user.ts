import config from '@payload-config'
import { getPayload } from 'payload'

const email = process.argv.at(-1) ?? ''
if (!email.includes('@')) throw new Error('Usage: pnpm user:create name@example.com')

const payload = await getPayload({ config })
await payload.create({ collection: 'users', data: { email, role: 'admin' } })
console.log(`Administrator created: ${email}`)
process.exit()

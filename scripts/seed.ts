import config from '@payload-config'
import { getPayload } from 'payload'

import { seed } from './seed/content'

if (process.env.REMOTE_BINDINGS === 'true') throw new Error('Invented data is only for local use.')

const payload = await getPayload({ config })
const { totalDocs } = await payload.count({ collection: 'services' })
if (totalDocs > 0) throw new Error('The database already has content.')

await seed(payload)
console.log('The site is filled with invented data.')
process.exit()

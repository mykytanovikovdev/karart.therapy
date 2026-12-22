import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { sqliteD1Adapter } from '@payloadcms/db-d1-sqlite'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import { r2Storage } from '@payloadcms/storage-r2'
import { buildConfig, type Config } from 'payload'

import { Media } from '@/collections/Media'
import { Users } from '@/collections/Users'
import { getCloudflare } from '@/lib/cloudflare'
import { workersLogger } from '@/lib/logger'

const dirname = path.dirname(fileURLToPath(import.meta.url))
const { env } = await getCloudflare()

export default buildConfig({
  admin: {
    user: Users.slug,
    importMap: { baseDir: dirname },
  },
  // WebCrypto on Workers allows at most 100k PBKDF2 iterations; Payload's default is 600k.
  auth: { passwordHashIterations: 100_000 },
  collections: [Users, Media],
  db: sqliteD1Adapter({
    binding: env.D1,
    // The schema changes only through migrations, locally too: pushing it on top of a
    // migrated database fails on existing indexes.
    push: false,
  }),
  editor: lexicalEditor(),
  // The site reads content through the Local API, the admin panel through REST.
  graphQL: { disable: true },
  logger:
    process.env.NODE_ENV === 'production'
      ? (workersLogger as unknown as Config['logger'])
      : undefined,
  plugins: [r2Storage({ bucket: env.R2, collections: { media: true } })],
  secret: process.env.PAYLOAD_SECRET ?? '',
  // Inside a Worker the request URL is plain http, so the origin cannot be taken from it.
  serverURL: process.env.SERVER_URL ?? '',
  typescript: { outputFile: path.resolve(dirname, 'payload-types.ts') },
})

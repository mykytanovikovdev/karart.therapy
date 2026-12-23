import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { sqliteD1Adapter } from '@payloadcms/db-d1-sqlite'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import { r2Storage } from '@payloadcms/storage-r2'
import { ru } from '@payloadcms/translations/languages/ru'
import { buildConfig, type Config } from 'payload'

import { Media } from '@/collections/Media'
import { Users } from '@/collections/Users'
import { getCloudflare } from '@/lib/cloudflare'
import { workersLogger } from '@/lib/logger'
import { MAX_FILE_SIZE } from '@/security/limits'

const dirname = path.dirname(fileURLToPath(import.meta.url))
const { env } = await getCloudflare()

export default buildConfig({
  admin: {
    // The default avatar sends a hash of the account's email to gravatar.com.
    avatar: 'default',
    components: {
      beforeLogin: ['/components/admin/NoAccount#NoAccount'],
      logout: { Button: '/components/admin/LogoutLink#LogoutLink' },
    },
    user: Users.slug,
    dateFormat: 'd MMMM yyyy, HH:mm',
    importMap: { baseDir: dirname },
  },
  collections: [Users, Media],
  db: sqliteD1Adapter({
    binding: env.D1,
    // The schema changes only through migrations, locally too: pushing it on top of a
    // migrated database fails on existing indexes.
    push: false,
  }),
  defaultDepth: 1,
  maxDepth: 4,
  editor: lexicalEditor(),
  i18n: { supportedLanguages: { ru }, fallbackLanguage: 'ru' },
  // The site reads content through the Local API, the admin panel through REST.
  graphQL: { disable: true },
  logger:
    process.env.NODE_ENV === 'production'
      ? (workersLogger as unknown as Config['logger'])
      : undefined,
  plugins: [r2Storage({ bucket: env.R2, collections: { media: true } })],
  secret: process.env.PAYLOAD_SECRET,
  // Inside a Worker the request URL is plain http, so the origin cannot be taken from it.
  serverURL: process.env.SERVER_URL,
  telemetry: false,
  typescript: { outputFile: path.resolve(dirname, 'payload-types.ts') },
  upload: { abortOnLimit: true, limits: { fileSize: MAX_FILE_SIZE, files: 1 } },
})

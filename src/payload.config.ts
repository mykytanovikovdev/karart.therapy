import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { sqliteD1Adapter } from '@payloadcms/db-d1-sqlite'
import { r2Storage } from '@payloadcms/storage-r2'
import { ru } from '@payloadcms/translations/languages/ru'
import { buildConfig, type Config } from 'payload'
import { deepMergeSimple } from 'payload/shared'

import { Documents } from '@/collections/Documents'
import { Events } from '@/collections/Events'
import { Media } from '@/collections/Media'
import { Methods } from '@/collections/Methods'
import { Requests } from '@/collections/Requests'
import { Services } from '@/collections/Services'
import { Users } from '@/collections/Users'
import { About } from '@/globals/About'
import { ArtTherapy } from '@/globals/ArtTherapy'
import { Booking } from '@/globals/Booking'
import { Contacts } from '@/globals/Contacts'
import { EventsPage } from '@/globals/EventsPage'
import { Home } from '@/globals/Home'
import { MethodsPage } from '@/globals/MethodsPage'
import { Prices } from '@/globals/Prices'
import { Privacy } from '@/globals/Privacy'
import { Rules } from '@/globals/Rules'
import { ServicesPage } from '@/globals/ServicesPage'
import { SiteSettings } from '@/globals/SiteSettings'
import { editorWording, seoWording, wording } from '@/content/payload.ru'
import { getCloudflare } from '@/lib/cloudflare'
import { editor } from '@/lib/admin/editor'
import { workersLogger } from '@/lib/logger'
import { revalidateOnPublish } from '@/lib/revalidate'
import { seo } from '@/lib/search/seo'
import { MAX_FILE_SIZE } from '@/security/limits'

const dirname = path.dirname(fileURLToPath(import.meta.url))
const { env } = await getCloudflare()

const payloadConfig = buildConfig({
  admin: {
    // The default avatar sends a hash of the account's email to gravatar.com.
    avatar: 'default',
    components: {
      actions: ['/components/admin/SiteLink#SiteLink'],
      beforeLogin: ['/components/admin/NoAccount#NoAccount'],
      graphics: { Icon: '/components/admin/HomeIcon#HomeIcon' },
      Nav: '/components/admin/Nav#Nav',
      views: { dashboard: { Component: '/components/admin/Dashboard#Dashboard' } },
    },
    user: Users.slug,
    meta: { titleSuffix: ' — админка сайта' },
    dateFormat: 'd MMMM yyyy, HH:mm',
    importMap: { baseDir: dirname },
  },
  collections: [Requests, Services, Methods, Events, Media, Documents, Users],
  globals: [
    Home,
    About,
    ServicesPage,
    Prices,
    MethodsPage,
    EventsPage,
    Contacts,
    Booking,
    ArtTherapy,
    Rules,
    Privacy,
    SiteSettings,
  ],
  db: sqliteD1Adapter({
    binding: env.D1,
    // The schema changes only through migrations, locally too: pushing it on top of a
    // migrated database fails on existing indexes.
    push: false,
  }),
  defaultDepth: 1,
  maxDepth: 4,
  editor,
  i18n: {
    supportedLanguages: { ru },
    fallbackLanguage: 'ru',
    translations: { ru: { ...wording, 'plugin-seo': seoWording } },
  },
  // The site reads content through the Local API, the admin panel through REST.
  graphQL: { disable: true },
  logger:
    process.env.NODE_ENV === 'production'
      ? (workersLogger as unknown as Config['logger'])
      : undefined,
  plugins: [
    r2Storage({
      bucket: env.R2,
      collections: { media: true, documents: { prefix: 'documents' } },
    }),
    seo,
    revalidateOnPublish,
  ],
  secret: process.env.PAYLOAD_SECRET,
  // Inside a Worker the request URL is plain http, so the origin cannot be taken from it.
  serverURL: process.env.SERVER_URL,
  telemetry: false,
  typescript: { outputFile: path.resolve(dirname, 'payload-types.ts') },
  upload: { abortOnLimit: true, limits: { fileSize: MAX_FILE_SIZE, files: 1 } },
})

export default payloadConfig.then((config) => {
  const { ru } = config.i18n.translations as Record<string, Record<string, object>>
  if (ru) ru.lexical = deepMergeSimple(ru.lexical ?? {}, editorWording)
  return config
})

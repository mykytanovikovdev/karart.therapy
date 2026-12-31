import { revalidatePath } from 'next/cache'
import type { PayloadRequest, Plugin } from 'payload'

/** Nothing of these is on the site. */
const PRIVATE = new Set(['requests', 'users'])

/** Pages share the header, the footer, prices and photos, and there are few of them: all are renewed at once. */
export const revalidateSite = () => {
  revalidatePath('/', 'layout')
}

/**
 * The status alone does not tell a saved draft from a page that was taken off the site. The query does not either:
 * several entries published at once arrive with `draft=true`.
 */
const afterChange = ({ doc, req }: { doc: { _status?: string }; req: PayloadRequest }) => {
  const isDraftSaved = req.query.draft === 'true' && doc._status !== 'published'
  if (!isDraftSaved) revalidateSite()
}

/** Scripts and tests change content outside Next.js, where there is nothing to revalidate. */
export const revalidateOnPublish: Plugin = (config) =>
  process.env.NEXT_RUNTIME === undefined
    ? config
    : {
        ...config,
        collections: config.collections?.map((collection) =>
          PRIVATE.has(collection.slug)
            ? collection
            : {
                ...collection,
                hooks: {
                  ...collection.hooks,
                  afterChange: [...(collection.hooks?.afterChange ?? []), afterChange],
                  afterDelete: [...(collection.hooks?.afterDelete ?? []), revalidateSite],
                },
              },
        ),
        globals: config.globals?.map((global) => ({
          ...global,
          hooks: {
            ...global.hooks,
            afterChange: [...(global.hooks?.afterChange ?? []), afterChange],
          },
        })),
      }

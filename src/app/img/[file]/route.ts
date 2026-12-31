import { getCloudflare } from '@/lib/cloudflare'
import { PHOTO_WIDTHS } from '@/lib/photo'
import { siteAddress } from '@/lib/search/site-address'

const QUALITY = 75
const FORMATS = ['image/avif', 'image/webp'] as const

const notFound = () => new Response('Not found.', { status: 404 })

/** Smaller copies of uploaded photos: docs/images.md. */
export async function GET(request: Request): Promise<Response> {
  const { pathname, searchParams } = new URL(request.url)
  const width = PHOTO_WIDTHS.find((allowed) => String(allowed) === searchParams.get('w'))
  if (!width) return new Response('Unsupported width.', { status: 400 })

  // Photos lie in the root of the bucket, everything else in folders.
  const file = decodeURIComponent(pathname.replace('/img/', ''))
  if (file.includes('/')) return notFound()

  const { env, ctx } = await getCloudflare()
  const { R2, IMAGES } = env as Cloudflare.Env
  const photo = await R2.head(file)
  if (!photo) return notFound()

  const accept = request.headers.get('accept') ?? ''
  const format = FORMATS.find((type) => accept.includes(type)) ?? 'image/jpeg'

  // The key is the content, not the name: a new photo can take the name of a deleted one.
  const key = siteAddress(`/img/${photo.etag}/${width}/${format}`)
  // `next dev` runs in Node.js, which has no Cache API.
  const cache = (globalThis as unknown as { caches?: { default: Cache } }).caches?.default
  const cached = await cache?.match(key)
  if (cached) return cached

  const original = await R2.get(file)
  if (!original) return notFound()

  try {
    const result = await IMAGES.input(original.body as ReadableStream<Uint8Array>)
      .transform({ width, fit: 'scale-down' })
      .output({ format, quality: QUALITY })
    // Not result.response(): in `next dev` that is a Response of another realm, which Next.js refuses.
    const response = new Response(result.image(), {
      headers: {
        'content-type': result.contentType(),
        'cache-control': 'public, max-age=86400, s-maxage=31536000',
        vary: 'accept',
      },
    })
    if (cache) ctx.waitUntil(cache.put(key, response.clone()))
    return response
  } catch (error) {
    // A heavy photo is better than none, for example when the monthly limit of Images is used up.
    console.error('A photo was not resized.', error)
    return new Response(null, {
      status: 307,
      headers: {
        location: `/api/media/file/${encodeURIComponent(file)}`,
        'cache-control': 'no-store',
      },
    })
  }
}

import type { Media } from '@/payload-types'

/** The list is short on purpose: every size of every photo is paid for once a month. */
export const PHOTO_WIDTHS = [320, 640, 960, 1200, 1920]

export const photoUrl = (file: string, width: number): string =>
  `/img/${encodeURIComponent(file)}?w=${width}`

/** What the browser has to know to show a photo whole. */
export interface ViewedPhoto {
  filename: string
  alt: string
  width: number
  height: number
  caption?: string | null
}

/** Nothing for a record without a file, so that lists can be flattened. */
export const viewedPhoto = (
  { filename, alt, width, height }: Media,
  caption?: string | null,
): ViewedPhoto[] => (filename && width && height ? [{ filename, alt, width, height, caption }] : [])

/** The list is short on purpose: every size of every photo is paid for once a month. */
export const PHOTO_WIDTHS = [320, 640, 960, 1200, 1920] as const

export const photoUrl = (file: string, width: (typeof PHOTO_WIDTHS)[number]): string =>
  `/img/${encodeURIComponent(file)}?w=${width}`

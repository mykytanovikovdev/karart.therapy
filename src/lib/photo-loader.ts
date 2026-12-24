'use client'

import type { ImageLoaderProps } from 'next/image'

import { photoUrl } from './photo'

/** For next/image, where `src` is the name of an uploaded file. */
export default function photoLoader({ src, width }: ImageLoaderProps): string {
  return photoUrl(src, width)
}

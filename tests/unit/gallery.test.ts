import { describe, expect, it } from 'vitest'

import { gallerySizes } from '@/components/event/gallery'

const lying = { width: 3000, height: 2000 }
const upright = { width: 2000, height: 3000 }

describe('the size of a photo in a gallery', () => {
  it('is that of its place when the photo is as narrow as the place', () => {
    expect(gallerySizes(upright, 0, 4)).toBe('(width >= 760px) 420px, 50vw')
    expect(gallerySizes(upright, 0, 3)).toBe('(width >= 760px) 280px, 50vw')
  })

  it('is larger when the sides of the photo are cut off', () => {
    expect(gallerySizes(lying, 0, 4)).toBe('(width >= 760px) 788px, 94vw')
  })

  it('is the whole screen of a phone for the last odd one', () => {
    expect(gallerySizes(upright, 2, 3)).toBe('(width >= 760px) 280px, 100vw')
    expect(gallerySizes(lying, 2, 3)).toBe('(width >= 760px) 525px, 113vw')
  })

  it('is known without the sizes of the file', () => {
    expect(gallerySizes({}, 0, 2)).toBe('(width >= 760px) 420px, 50vw')
  })
})

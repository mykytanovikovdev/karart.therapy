import { describe, expect, it } from 'vitest'

import { stripMetadata } from '@/lib/admin/strip-metadata'

import { jpeg, png, webp } from '../fixtures'
import { photoFromPhone, segment } from '../photo-from-phone'

const SECRET = 'GPS 41.6168N 41.6367E'

function chunk(type: string, data: string): Buffer {
  const result = Buffer.alloc(12 + data.length)
  result.writeUInt32BE(data.length)
  result.write(type + data, 4, 'latin1')
  return result
}

describe('JPEG', () => {
  it('without metadata is not changed', () => {
    expect(stripMetadata(jpeg).equals(jpeg)).toBe(true)
  })

  it.each(['big', 'little'] as const)(
    'from a phone keeps only the rotation (%s-endian)',
    (order) => {
      const cleaned = stripMetadata(photoFromPhone({ secret: SECRET, orientation: 6, order }))

      expect(cleaned.includes('GPS')).toBe(false)
      expect(cleaned.toString('hex')).toContain('011200030000000100060000')
      // Everything else is the original picture, byte for byte.
      expect(cleaned.subarray(-(jpeg.length - 2)).equals(jpeg.subarray(2))).toBe(true)
    },
  )

  it('keeps the color profile and drops other data of applications', () => {
    const profile = segment(0xe2, 'ICC_PROFILE\0colors')
    const rest = [segment(0xe2, `MPF\0${SECRET}`), segment(0xed, SECRET), segment(0xfe, SECRET)]
    const photo = Buffer.concat([jpeg.subarray(0, 2), profile, ...rest, jpeg.subarray(2)])

    expect(
      stripMetadata(photo).equals(Buffer.concat([jpeg.subarray(0, 2), profile, jpeg.subarray(2)])),
    ).toBe(true)
  })

  it('loses the pictures that a phone adds after the end', () => {
    const second = photoFromPhone({ secret: SECRET, orientation: 1 })
    expect(stripMetadata(Buffer.concat([jpeg, second])).equals(jpeg)).toBe(true)
  })

  it('that is cut off is refused', () => {
    expect(() => stripMetadata(jpeg.subarray(0, -2))).toThrow(RangeError)
    expect(() => stripMetadata(jpeg.subarray(0, 60))).toThrow(RangeError)
  })
})

describe('PNG', () => {
  const end = png.length - 12

  it.each(['eXIf', 'tEXt', 'zTXt', 'iTXt', 'tIME', 'caBX', 'neWs'])(
    'loses the %s chunk',
    (type) => {
      const photo = Buffer.concat([
        png.subarray(0, end),
        chunk(type, SECRET),
        png.subarray(end),
        Buffer.from(SECRET),
      ])
      expect(stripMetadata(photo).equals(png)).toBe(true)
    },
  )

  it('that is cut off is refused', () => {
    expect(() => stripMetadata(png.subarray(0, -4))).toThrow(RangeError)
  })
})

describe('WebP', () => {
  const riff = (...chunks: Buffer[]) => {
    const body = Buffer.concat(chunks)
    const header = Buffer.from('RIFF0000WEBP')
    header.writeUInt32LE(body.length + 4, 4)
    return Buffer.concat([header, body])
  }
  const webpChunk = (type: string, data: Buffer) => {
    const header = Buffer.from(`${type}0000`)
    header.writeUInt32LE(data.length, 4)
    return Buffer.concat([header, data, Buffer.alloc(data.length % 2)])
  }
  const features = (flags: number) =>
    webpChunk('VP8X', Buffer.from([flags, 0, 0, 0, 15, 0, 0, 7, 0, 0]))
  const picture = webp.subarray(12)

  it('loses EXIF and XMP and no longer announces them', () => {
    const photo = riff(
      features(0x2c),
      picture,
      webpChunk('EXIF', Buffer.from(SECRET)),
      webpChunk('XMP ', Buffer.from(SECRET)),
      webpChunk('C2PA', Buffer.from(SECRET)),
    )
    expect(stripMetadata(photo).equals(riff(features(0x20), picture))).toBe(true)
    expect(stripMetadata(webp).equals(webp)).toBe(true)
  })

  it('that is cut off is refused', () => {
    expect(() => stripMetadata(webp.subarray(0, -2))).toThrow(RangeError)
  })
})

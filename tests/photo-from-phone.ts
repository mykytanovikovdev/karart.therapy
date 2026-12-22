import { jpeg } from './fixtures'

export function segment(marker: number, content: string | Buffer): Buffer {
  const data = Buffer.from(content as string, 'latin1')
  const header = Buffer.from([0xff, marker, 0, 0])
  header.writeUInt16BE(data.length + 2, 2)
  return Buffer.concat([header, data])
}

interface PhotoOptions {
  /** Stands for the coordinates. */
  secret: string
  orientation: number
  order?: 'big' | 'little'
}

/** A valid JPEG with an Exif segment: orientation in the directory, the secret after it. */
export function photoFromPhone({ secret, orientation, order = 'big' }: PhotoOptions): Buffer {
  const isLittle = order === 'little'
  const exif = Buffer.alloc(32)
  const view = new DataView(exif.buffer, exif.byteOffset)
  exif.write(`Exif\0\0${isLittle ? 'II' : 'MM'}`, 'latin1')
  view.setUint16(8, 42, isLittle)
  view.setUint32(10, 8, isLittle)
  view.setUint16(14, 1, isLittle)
  view.setUint16(16, 0x0112, isLittle)
  view.setUint16(18, 3, isLittle)
  view.setUint32(20, 1, isLittle)
  view.setUint16(24, orientation, isLittle)

  const metadata = segment(0xe1, Buffer.concat([exif, Buffer.from(secret)]))
  return Buffer.concat([jpeg.subarray(0, 2), metadata, jpeg.subarray(2)])
}

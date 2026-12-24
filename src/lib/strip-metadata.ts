const EOI = 0xd9
const SOS = 0xda
const COMMENT = 0xfe
const APP0 = 0xe0
const APP1 = 0xe1
const APP15 = 0xef

/** Application segments that change how a photo looks. */
const VISIBLE_SEGMENTS = ['JFIF\0', 'ICC_PROFILE\0', 'Adobe']
const PNG_SIGNATURE = '\x89PNG\r\n\x1a\n'
/** The picture, its colors, transparency and animation. New kinds of metadata appear, so the rest goes. */
const VISIBLE_PNG = new Set(
  'IHDR PLTE IDAT IEND tRNS bKGD gAMA cHRM sRGB iCCP sBIT cICP mDCV cLLI pHYs acTL fcTL fdAT'.split(
    ' ',
  ),
)
const VISIBLE_WEBP = new Set(['VP8 ', 'VP8L', 'VP8X', 'ALPH', 'ANIM', 'ANMF', 'ICCP'])
const WEBP_METADATA_FLAGS = 0x0c

const text = (source: Buffer, start: number, end: number) => source.toString('latin1', start, end)

function readOrientation(segment: Buffer): number | undefined {
  if (text(segment, 4, 10) !== 'Exif\0\0') return undefined

  const tiff = segment.subarray(10)
  const view = new DataView(tiff.buffer, tiff.byteOffset, tiff.byteLength)
  const isLittleEndian = text(tiff, 0, 2) === 'II'
  const directory = view.getUint32(4, isLittleEndian)
  const count = view.getUint16(directory, isLittleEndian)

  for (let index = 0; index < count; index += 1) {
    const entry = directory + 2 + index * 12
    if (view.getUint16(entry, isLittleEndian) === 0x0112) {
      return view.getUint16(entry + 8, isLittleEndian)
    }
  }
  return undefined
}

/** An Exif segment that holds nothing but the orientation. */
function orientationSegment(orientation: number): Buffer {
  const segment = Buffer.from(
    'ffe10022457869660000' + '4d4d002a00000008' + '0001' + '011200030000000100000000' + '00000000',
    'hex',
  )
  segment.writeUInt16BE(orientation, 28)
  return segment
}

/** Position of the first marker after compressed image data. */
function findMarker(source: Buffer, start: number): number {
  let position = source.indexOf(0xff, start)
  while (position !== -1) {
    const next = source[position + 1] ?? 0
    const isImageData = next === 0 || next === 0xff || (next >= 0xd0 && next <= 0xd7)
    if (!isImageData) return position
    position = source.indexOf(0xff, position + 1)
  }
  throw new RangeError('The image has no end')
}

function isVisibleSegment(marker: number, segment: Buffer): boolean {
  if (marker === COMMENT) return false
  if (marker < APP0 || marker > APP15) return true
  return VISIBLE_SEGMENTS.some((name) => text(segment, 4, 4 + name.length) === name)
}

function stripJpeg(source: Buffer): Buffer {
  const kept: Buffer[] = []
  let orientation: number | undefined
  let position = 2

  for (;;) {
    position = findMarker(source, position)
    const marker = source.readUInt8(position + 1)
    // Phones append more pictures after the end, each with metadata of its own.
    if (marker === EOI) break

    const end = position + 2 + source.readUInt16BE(position + 2)
    if (end > source.length) throw new RangeError('A segment is cut off')
    const segment = source.subarray(position, end)
    if (marker === APP1) orientation ??= readOrientation(segment)
    if (isVisibleSegment(marker, segment)) kept.push(segment)

    position = end
    if (marker === SOS) {
      const imageEnd = findMarker(source, position)
      kept.push(source.subarray(position, imageEnd))
      position = imageEnd
    }
  }

  return Buffer.concat([
    source.subarray(0, 2),
    ...(orientation ? [orientationSegment(orientation)] : []),
    ...kept,
    Buffer.from([0xff, EOI]),
  ])
}

function stripPng(source: Buffer): Buffer {
  const kept = [source.subarray(0, PNG_SIGNATURE.length)]
  let position = PNG_SIGNATURE.length
  let type = ''

  while (type !== 'IEND') {
    const end = position + 12 + source.readUInt32BE(position)
    if (end > source.length) throw new RangeError('A chunk is cut off')
    type = text(source, position + 4, position + 8)
    if (VISIBLE_PNG.has(type)) kept.push(source.subarray(position, end))
    position = end
  }
  return Buffer.concat(kept)
}

function stripWebp(source: Buffer): Buffer {
  const kept: Buffer[] = []
  const fileEnd = 8 + source.readUInt32LE(4)
  if (fileEnd > source.length) throw new RangeError('The file is cut off')

  for (let position = 12; position < fileEnd;) {
    const size = source.readUInt32LE(position + 4)
    const end = position + 8 + size + (size % 2)
    const type = text(source, position, position + 4)
    if (VISIBLE_WEBP.has(type)) {
      const chunk = Buffer.from(source.subarray(position, end))
      if (type === 'VP8X') chunk.writeUInt8(chunk.readUInt8(8) & ~WEBP_METADATA_FLAGS, 8)
      kept.push(chunk)
    }
    position = end
  }

  const body = Buffer.concat(kept)
  const header = Buffer.from(source.subarray(0, 12))
  header.writeUInt32LE(body.length + 4, 4)
  return Buffer.concat([header, body])
}

/**
 * Removes everything a photo says about where, when and with what it was taken. The picture itself is
 * not compressed again. Formats other than JPEG, PNG and WebP are returned as they are.
 *
 * @throws RangeError when the file is damaged
 */
export function stripMetadata(source: Buffer): Buffer {
  if (source.readUInt16BE(0) === 0xffd8) return stripJpeg(source)
  if (text(source, 0, 8) === PNG_SIGNATURE) return stripPng(source)
  if (text(source, 0, 4) === 'RIFF' && text(source, 8, 12) === 'WEBP') return stripWebp(source)
  return source
}

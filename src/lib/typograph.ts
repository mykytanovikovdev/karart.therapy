const NBSP = '\u00a0'
const WORD_JOINER = '\u2060'
const SHORT_WORD =
  /(?<![\p{L}\d-])(в|во|и|с|к|ко|о|у|а|я|на|не|но|по|из|за|от|до|со|об|ул\.) (?=\S)/giu

/** Keeps short words, numbers and dashes from hanging at the end of a line, and "арт-терапия" in one piece. */
export const typograph = (text: string): string =>
  text
    .replace(SHORT_WORD, `$1${NBSP}`)
    // Again for the second of two short words in a row: the first pass has consumed its space.
    .replace(SHORT_WORD, `$1${NBSP}`)
    .replace(/(\d) (?=[а-яё])/gi, `$1${NBSP}`)
    // The number of a house stays with its street.
    .replace(/(ул\.\u00a0\S+,) (?=\d)/g, `$1${NBSP}`)
    .replace(/ — /g, `${NBSP}— `)
    .replace(/(арт-)(?=[а-яё])/gi, `$1${WORD_JOINER}`)

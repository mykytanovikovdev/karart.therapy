/** Paragraphs or items of a list: an editor writes each on its own line. */
export const toLines = (text: string): string[] =>
  text
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)

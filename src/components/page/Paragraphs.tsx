import { toLines } from '@/lib/lines'
import { typograph } from '@/lib/typograph'

export const Paragraphs = ({ text }: { text: string }) =>
  toLines(text).map((paragraph) => <p key={paragraph}>{typograph(paragraph)}</p>)

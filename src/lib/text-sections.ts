import type {
  SerializedEditorState,
  SerializedLexicalNode,
} from '@payloadcms/richtext-lexical/lexical'

export interface TextSection {
  /** Only the text before the first heading has none. */
  heading?: { id: string; title: string }
  nodes: SerializedLexicalNode[]
}

interface Parent extends SerializedLexicalNode {
  children?: SerializedLexicalNode[]
  tag?: string
  text?: string
}

const toPlainText = ({ text = '', children = [] }: Parent): string =>
  text + children.map(toPlainText).join('')

/** The editor of the admin panel leaves an empty paragraph when a text is erased. */
export const hasText = (
  content?: Pick<SerializedEditorState, 'root'> | null,
): content is Pick<SerializedEditorState, 'root'> =>
  Boolean(content && toPlainText(content.root).trim())

const toId = (title: string) =>
  title
    .toLowerCase()
    .replace(/[^\p{L}\d]+/gu, '-')
    .replace(/^-|-$/g, '')

/** Splits a text at its main headings, for a table of contents. */
export function toSections({ root }: Pick<SerializedEditorState, 'root'>): TextSection[] {
  const sections: TextSection[] = []
  for (const node of root.children as Parent[]) {
    if (node.type === 'heading' && node.tag === 'h2') {
      const title = toPlainText(node)
      const id = toId(title)
      const isTaken = sections.some(({ heading }) => heading?.id === id)
      sections.push({
        heading: { id: isTaken ? `${id}-${sections.length}` : id, title },
        nodes: [],
      })
    } else {
      if (sections.length === 0) sections.push({ nodes: [] })
      sections.at(-1)?.nodes.push(node)
    }
  }
  return sections
}

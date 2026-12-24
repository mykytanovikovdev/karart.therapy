import {
  RichText,
  TextJSXConverter,
  type JSXConvertersFunction,
} from '@payloadcms/richtext-lexical/react'
import type { SerializedEditorState } from '@payloadcms/richtext-lexical/lexical'

import { typograph } from '@/lib/typograph'

const converters: JSXConvertersFunction = ({ defaultConverters }) => ({
  ...defaultConverters,
  text: ({ node, ...rest }) => {
    const convert = TextJSXConverter.text
    return typeof convert === 'function'
      ? convert({ ...rest, node: { ...node, text: typograph(node.text) } })
      : typograph(node.text)
  },
})

/** A text from the editor of the admin panel, without a block around it. */
export const FormattedText = ({ content }: { content: Pick<SerializedEditorState, 'root'> }) => (
  <RichText converters={converters} data={content} disableContainer />
)

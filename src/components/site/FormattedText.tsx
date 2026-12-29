import {
  RichText,
  TextJSXConverter,
  type JSXConverterArgs,
  type JSXConvertersFunction,
} from '@payloadcms/richtext-lexical/react'
import type { SerializedTextNode } from '@payloadcms/richtext-lexical'
import type { SerializedEditorState } from '@payloadcms/richtext-lexical/lexical'
import type { ReactNode } from 'react'

import { typograph } from '@/lib/typograph'

export function convertText({ node, ...rest }: JSXConverterArgs<SerializedTextNode>): ReactNode {
  const convert = TextJSXConverter.text
  return typeof convert === 'function'
    ? convert({ ...rest, node: { ...node, text: typograph(node.text) } })
    : typograph(node.text)
}

const converters: JSXConvertersFunction = ({ defaultConverters }) => ({
  ...defaultConverters,
  text: convertText,
})

/** A text from the editor of the admin panel, without a block around it. */
export const FormattedText = ({ content }: { content: Pick<SerializedEditorState, 'root'> }) => (
  <RichText converters={converters} data={content} disableContainer />
)

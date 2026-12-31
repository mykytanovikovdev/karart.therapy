import {
  BlockquoteFeature,
  BoldFeature,
  FixedToolbarFeature,
  HeadingFeature,
  InlineToolbarFeature,
  ItalicFeature,
  lexicalEditor,
  LinkFeature,
  OrderedListFeature,
  ParagraphFeature,
  UnorderedListFeature,
} from '@payloadcms/richtext-lexical'

export const LINK_RULE = 'Адрес начинается с https:// или с / для страниц сайта'

const isSafeLink = (value: unknown): boolean =>
  typeof value === 'string' && /^((https:\/\/|mailto:|tel:|#)\S+|\/(?![/\\])\S*)$/.test(value)

export const textFeatures = [
  ParagraphFeature(),
  HeadingFeature({ enabledHeadingSizes: ['h2', 'h3'] }),
  BoldFeature(),
  ItalicFeature(),
  UnorderedListFeature(),
  OrderedListFeature(),
  BlockquoteFeature(),
  LinkFeature({
    enabledCollections: [],
    fields: ({ defaultFields }) =>
      defaultFields.map((field) =>
        'name' in field && field.name === 'url'
          ? {
              ...field,
              validate: (value: unknown) => isSafeLink(value) || LINK_RULE,
            }
          : field,
      ) as typeof defaultFields,
  }),
  FixedToolbarFeature(),
  InlineToolbarFeature(),
]

/** Colors, fonts and alignment are left out: the design decides them. */
export const editor = lexicalEditor({ features: textFeatures })

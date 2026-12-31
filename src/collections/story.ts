import {
  AlignFeature,
  BlocksFeature,
  createServerFeature,
  lexicalEditor,
  TextStateFeature,
} from '@payloadcms/richtext-lexical'
import type { Block, FlattenedField, RichTextField, RichTextFieldValidation } from 'payload'
import { richText } from 'payload/shared'

import { line, matching, paragraphs, photo } from '@/fields'
import { LINK_RULE, textFeatures } from '@/lib/admin/editor'
import { YOUTUBE_LINK } from '@/lib/events/youtube'

const caption = line('caption', 'Подпись', { required: false })

const consent = 'Если на фото видны гости, сначала спросите их согласие.'

const blocks: Block[] = [
  // The menu of the editor puts the first one at the end.
  {
    slug: 'divider',
    interfaceName: 'DividerBlock',
    labels: { singular: 'Черта между частями', plural: 'Черты' },
    fields: [],
  },
  {
    slug: 'photo',
    interfaceName: 'PhotoBlock',
    labels: { singular: 'Фото', plural: 'Фото' },
    fields: [
      photo('photo', 'Фото', { description: consent }),
      {
        name: 'size',
        type: 'radio',
        label: 'Размер',
        defaultValue: 'large',
        options: [
          { label: 'Крупное', value: 'large' },
          { label: 'Небольшое', value: 'small' },
        ],
        admin: { description: 'Вертикальное фото всегда небольшое, чтобы поместиться на экран.' },
      },
      caption,
    ],
  },
  {
    slug: 'beside',
    interfaceName: 'BesideBlock',
    labels: { singular: 'Фото и текст рядом', plural: 'Фото и текст рядом' },
    fields: [
      photo('photo', 'Фото', { description: consent }),
      paragraphs('text', 'Текст'),
      {
        name: 'side',
        type: 'radio',
        label: 'Где фото',
        defaultValue: 'left',
        options: [
          { label: 'Слева', value: 'left' },
          { label: 'Справа', value: 'right' },
        ],
        admin: { description: 'На телефоне фото всегда над текстом.' },
      },
    ],
  },
  {
    slug: 'gallery',
    interfaceName: 'GalleryBlock',
    labels: { singular: 'Несколько фото', plural: 'Несколько фото' },
    fields: [
      {
        name: 'photos',
        type: 'upload',
        relationTo: 'media',
        hasMany: true,
        required: true,
        minRows: 2,
        maxRows: 6,
        label: 'Фото',
        admin: { description: `От двух до шести. ${consent}` },
      },
    ],
  },
  {
    slug: 'video',
    interfaceName: 'VideoBlock',
    labels: { singular: 'Видео с YouTube', plural: 'Видео с YouTube' },
    fields: [
      matching('url', 'Ссылка на видео', {
        pattern: YOUTUBE_LINK,
        message: 'Нужна ссылка на видео из YouTube: Поделиться → Копировать.',
        description: 'В YouTube: Поделиться → Копировать.',
      }),
      photo('cover', 'Картинка до нажатия'),
      caption,
    ],
  },
  {
    slug: 'columns',
    interfaceName: 'ColumnsBlock',
    labels: { singular: 'Текст в два столбца', plural: 'Текст в два столбца' },
    fields: [
      line('leftTitle', 'Заголовок слева', { required: false }),
      paragraphs('left', 'Текст слева'),
      line('rightTitle', 'Заголовок справа', { required: false }),
      paragraphs('right', 'Текст справа', { description: 'На телефоне он встанет под левым.' }),
    ],
  },
  {
    slug: 'question',
    interfaceName: 'QuestionBlock',
    labels: { singular: 'Вопрос с ответом', plural: 'Вопросы с ответами' },
    fields: [line('question', 'Вопрос'), paragraphs('answer', 'Ответ')],
  },
]

/** Payload knows an insertion only inside its editor, and the preview and the photos need its fields, too. */
export const insertionFields = new Map(
  blocks.map(({ slug, fields }) => [slug, fields as FlattenedField[]]),
)

const labels = new Map(
  [...insertionFields.values()].flat().map(({ name, label }) => [name, label as string]),
)

/** The editor answers in English and with names from the code. */
const isStory: RichTextFieldValidation = async (value, options) => {
  const result = await richText(value, options)
  if (String(result).startsWith('link')) return `В тексте есть ссылка с ошибкой. ${LINK_RULE}.`
  const [, names] = /invalid: (.+)$/.exec(String(result)) ?? []
  if (!names) return result
  const empty = names.split(', ').map((name) => `«${labels.get(name) ?? name}»`)
  return `Во вставке не заполнено или заполнено с ошибкой: ${[...new Set(empty)].join(', ')}.`
}

/** Without it nothing is inserted while a photo or another insertion is chosen, and nobody would guess why. */
const InsertAfterChosen = createServerFeature({
  key: 'insertAfterChosen',
  feature: { ClientFeature: '/components/admin/InsertAfterChosen#InsertAfterChosen' },
})

/** Freedom within the design: she chooses the role of a text, and the site its look. */
export const story: RichTextField = {
  name: 'story',
  type: 'richText',
  label: 'Рассказ о встрече',
  validate: isStory,
  admin: {
    description:
      'Можно пару строк, можно целый рассказ. Фото, видео и вопросы — в меню «Вставить», заголовки — в меню «Абзац»: «Заголовок 2» начинает новую часть, «Заголовок 3» помельче. Если оставить пустым, у анонса не будет своей страницы и кнопки «Подробнее».',
  },
  editor: lexicalEditor({
    features: [
      ...textFeatures,
      AlignFeature(),
      TextStateFeature({
        state: {
          look: {
            large: { label: 'Крупный текст', css: { 'font-size': '1.35em' } },
            thread: { label: 'Красный текст', css: { color: 'var(--theme-error-600)' } },
            quiet: { label: 'Тихий текст', css: { opacity: '0.65' } },
          },
        },
      }),
      BlocksFeature({
        blocks: blocks.map((block) => ({ ...block, admin: { disableBlockName: true } })),
      }),
      InsertAfterChosen(),
    ],
  }),
}

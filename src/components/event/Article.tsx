import { RichText, type JSXConvertersFunction } from '@payloadcms/richtext-lexical/react'
import type { CSSProperties } from 'react'

import { Paragraphs } from '@/components/page/Paragraphs'
import { PhotoLink } from '@/components/photo/PhotoLink'
import { convertText } from '@/components/site/FormattedText'
import { Photo } from '@/components/site/Photo'
import { isLoaded } from '@/lib/content'
import { viewedPhoto } from '@/lib/photo'
import { typograph } from '@/lib/typograph'
import { youtubeVideo } from '@/lib/events/youtube'
import type {
  BesideBlock,
  ColumnsBlock,
  EventItem,
  GalleryBlock,
  Media,
  PhotoBlock,
  QuestionBlock,
  VideoBlock,
} from '@/payload-types'

import styles from './Article.module.scss'
import { Video } from './Video'

const isUpright = ({ width, height }: Media) => (height ?? 0) > (width ?? 0)

const blocks = {
  photo: ({ node: { fields } }: { node: { fields: PhotoBlock } }) => {
    const { photo, size, caption } = fields
    if (!isLoaded(photo)) return null
    const isNarrow = size === 'small' || isUpright(photo)
    return (
      <figure className={`${styles.figure} ${isNarrow ? styles.narrow : ''}`}>
        <div className={styles.photo}>
          <Photo photo={photo} sizes={isNarrow ? '440px' : '(width >= 760px) 840px, 100vw'} />
          <PhotoLink photos={viewedPhoto(photo, caption)} />
        </div>
        {caption && <figcaption>{typograph(caption)}</figcaption>}
      </figure>
    )
  },
  beside: ({ node: { fields } }: { node: { fields: BesideBlock } }) => (
    <div className={`${styles.beside} ${fields.side === 'right' ? styles.right : ''}`}>
      {isLoaded(fields.photo) && (
        <div className={styles.photo}>
          <Photo photo={fields.photo} sizes="(width >= 760px) 320px, 100vw" />
          <PhotoLink photos={viewedPhoto(fields.photo)} />
        </div>
      )}
      <div className={styles.words}>
        <Paragraphs text={fields.text} />
      </div>
    </div>
  ),
  gallery: ({ node: { fields } }: { node: { fields: GalleryBlock } }) => {
    const photos = fields.photos.filter(isLoaded)
    const viewed = photos.flatMap((photo) => viewedPhoto(photo))
    return (
      <div
        className={styles.gallery}
        data-photos
        style={{ '--columns': photos.length % 3 ? 2 : 3 } as CSSProperties}
      >
        {photos.map((photo, index) => (
          <div key={index}>
            <Photo photo={photo} sizes="(width >= 760px) 420px, 50vw" isCropped />
            <PhotoLink photos={viewed} index={index} />
          </div>
        ))}
      </div>
    )
  },
  video: ({ node: { fields } }: { node: { fields: VideoBlock } }) => {
    const video = youtubeVideo(fields.url)
    // Only a draft may have a wrong link.
    if (!video) return <p>{fields.url}</p>
    return (
      <figure className={`${styles.figure} ${video.isUpright ? styles.narrow : ''}`}>
        <Video {...video} caption={fields.caption}>
          {isLoaded(fields.cover) && (
            <Photo photo={fields.cover} sizes="(width >= 760px) 840px, 100vw" isCropped />
          )}
        </Video>
        {fields.caption && <figcaption>{typograph(fields.caption)}</figcaption>}
      </figure>
    )
  },
  columns: ({ node: { fields } }: { node: { fields: ColumnsBlock } }) => (
    <div className={styles.columns}>
      {[
        { title: fields.leftTitle, text: fields.left },
        { title: fields.rightTitle, text: fields.right },
      ].map(({ title, text }, index) => (
        <div key={index}>
          {title && <h3>{typograph(title)}</h3>}
          <Paragraphs text={text} />
        </div>
      ))}
    </div>
  ),
  divider: () => <hr />,
  question: ({ node: { fields } }: { node: { fields: QuestionBlock } }) => (
    <details className={styles.question}>
      <summary>{typograph(fields.question)}</summary>
      <div>
        <Paragraphs text={fields.answer} />
      </div>
    </details>
  ),
}

const converters: JSXConvertersFunction = ({ defaultConverters }) => ({
  ...defaultConverters,
  text: (text) => {
    const { look } = (text.node.$ ?? {}) as { look?: string }
    const content = convertText(text)
    return look ? <span className={styles[look]}>{content}</span> : content
  },
  // An empty line is not a way to move a text: the distances are set by the design.
  paragraph: ({ node, nodesToJSX }) =>
    node.children.length > 0 && <p>{nodesToJSX({ nodes: node.children })}</p>,
  blocks,
})

/** The story of an event: one column from the first line to the last. */
export const Article = ({ story }: { story: NonNullable<EventItem['story']> }) => (
  <article className={styles.article}>
    <RichText converters={converters} data={story} disableContainer />
  </article>
)

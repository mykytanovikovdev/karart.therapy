/** What YouTube copies: a short link, the address of a page, of a vertical video or of a broadcast. */
export const YOUTUBE_LINK =
  /^https:\/\/(?:(?:www\.|m\.)?youtube\.com\/(?:watch\?(?:[^#]*&)?v=|(shorts)\/|live\/)|youtu\.be\/)([\w-]{11})(?![\w-])/

export interface YouTubeVideo {
  id: string
  isUpright: boolean
}

export function youtubeVideo(link: string): YouTubeVideo | undefined {
  const [, shorts, id] = YOUTUBE_LINK.exec(link) ?? []
  return id ? { id, isUpright: shorts !== undefined } : undefined
}

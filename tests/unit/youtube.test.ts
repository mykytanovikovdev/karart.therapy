import { expect, it } from 'vitest'

import { youtubeVideo } from '@/lib/events/youtube'

const id = 'a-B_3456789'

it.each([
  `https://youtu.be/${id}`,
  `https://youtu.be/${id}?si=share`,
  `https://www.youtube.com/watch?v=${id}`,
  `https://m.youtube.com/watch?app=desktop&v=${id}&t=10s`,
  `https://youtube.com/live/${id}?feature=share`,
])('knows the video of %s', (link) => {
  expect(youtubeVideo(link)).toEqual({ id, isUpright: false })
})

it('knows a vertical video', () => {
  expect(youtubeVideo(`https://youtube.com/shorts/${id}?si=share`)).toEqual({ id, isUpright: true })
})

it.each([
  '',
  '«Ссылка на видео» не заполнено',
  `http://youtu.be/${id}`,
  `https://youtu.be.evil.com/${id}`,
  `https://evil.com/youtu.be/${id}`,
  `https://youtu.be/${id}0`,
  'https://youtu.be/short',
  'https://www.youtube.com/@channel',
  `https://www.youtube.com/playlist?list=${id}`,
  `https://www.youtube.com/watch?list=1#v=${id}`,
])('finds no video in %j', (link) => {
  expect(youtubeVideo(link)).toBeUndefined()
})

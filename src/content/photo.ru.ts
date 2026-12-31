/** A photo shown whole. */
export const viewer = {
  open: (alt: string) => `Открыть фото целиком: ${alt}`,
  label: 'Просмотр фото',
  loading: 'Фото загружается',
  previous: 'Предыдущее фото',
  next: 'Следующее фото',
  count: (current: number, all: number) => `${current} из ${all}`,
  close: 'Закрыть фото',
} as const

export const video = {
  watch: 'Смотреть видео на YouTube',
  player: 'Видео на YouTube',
} as const

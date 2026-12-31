import type { EventItem } from '@/payload-types'

/** Without a story an event has no page of its own. An editor that was opened and left leaves empty lines. */
export const hasStory = <T extends Pick<EventItem, 'story'>>(
  event: T,
): event is T & { story: NonNullable<EventItem['story']> } =>
  event.story?.root.children.some(
    ({ type, children }) => type !== 'paragraph' || (children as unknown[]).length > 0,
  ) ?? false

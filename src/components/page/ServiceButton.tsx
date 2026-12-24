import { ButtonLink } from '@/components/site/ButtonLink'
import { ui } from '@/content/ui.ru'
import { pagePaths } from '@/lib/paths'
import type { Service } from '@/payload-types'

/** Therapy begins with the first meeting, and a place in a group is taken on its announcement. */
export const ServiceButton = ({ kind }: Pick<Service, 'kind'>) => (
  <ButtonLink
    href={kind === 'meeting' ? pagePaths['events-page'] : pagePaths.contacts}
    isQuiet={kind !== 'introduction'}
  >
    {ui.services.action[kind]}
  </ButtonLink>
)

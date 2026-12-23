import { ui } from '@/content/ui.ru'
import { pagePaths } from '@/lib/paths'

import { ButtonLink } from './ButtonLink'
import { PageIntro } from './PageIntro'

export const NotFoundMessage = () => (
  <PageIntro title={ui.notFound.title} lead={ui.notFound.text}>
    <ButtonLink href={pagePaths.home}>{ui.notFound.home}</ButtonLink>
  </PageIntro>
)

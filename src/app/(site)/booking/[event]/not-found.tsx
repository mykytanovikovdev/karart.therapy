import { ButtonLink } from '@/components/site/ButtonLink'
import { PageIntro } from '@/components/site/PageIntro'
import { ui } from '@/content/ui.ru'
import { pagePaths } from '@/lib/paths'

const { closed } = ui.booking.event

export default function EventNotFound() {
  return (
    <PageIntro title={closed.title} lead={closed.text}>
      <ButtonLink href={pagePaths['events-page']}>{closed.others}</ButtonLink>
    </PageIntro>
  )
}

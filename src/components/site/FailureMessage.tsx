import { ui } from '@/content/ui.ru'

import button from './ButtonLink.module.scss'
import { PageIntro } from './PageIntro'

export interface FailureProps {
  /** Asks the server for the page again. */
  retry: () => void
}

export const FailureMessage = ({ retry }: FailureProps) => (
  <PageIntro title={ui.failure.title} lead={ui.failure.text}>
    <button type="button" className={button.button} onClick={retry}>
      {ui.failure.retry}
    </button>
  </PageIntro>
)

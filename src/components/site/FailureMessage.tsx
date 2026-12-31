import { failure } from '@/content/failure.ru'

import button from './ButtonLink.module.scss'
import { PageIntro } from './PageIntro'

export interface FailureProps {
  /** Asks the server for the page again. */
  retry: () => void
}

export const FailureMessage = ({ retry }: FailureProps) => (
  <PageIntro title={failure.title} lead={failure.text}>
    <button type="button" className={button.button} onClick={retry}>
      {failure.retry}
    </button>
  </PageIntro>
)

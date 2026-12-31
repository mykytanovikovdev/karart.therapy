'use client'

import { FailureMessage, type FailureProps } from '@/components/site/FailureMessage'
import { failure } from '@/content/failure.ru'
import { fontVariables } from '@/lib/fonts'
import '@/styles/global.scss'

/** For a failure of the header or the footer: it takes the place of the whole document. */
export default function GlobalError(props: FailureProps) {
  return (
    <html lang="ru" className={fontVariables}>
      <body>
        <title>{failure.title}</title>
        <main>
          <FailureMessage {...props} />
        </main>
      </body>
    </html>
  )
}

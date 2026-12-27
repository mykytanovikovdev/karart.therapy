import { ButtonLink } from '@/components/site/ButtonLink'
import { ui } from '@/content/ui.ru'
import { getFirstMeeting } from '@/lib/content'
import { withFirstMeeting } from '@/lib/first-meeting'
import { pagePaths } from '@/lib/paths'
import { typograph } from '@/lib/typograph'

import styles from './Invitation.module.scss'
import { Section } from './Section'

interface InvitationProps {
  title: string
  text: string
  paper?: 'cream'
}

/** The end of an inner page. */
export async function Invitation({ title, text, paper }: InvitationProps) {
  const firstMeeting = await getFirstMeeting()

  return (
    <Section paper={paper} isLast>
      <div className={styles.invitation}>
        <h2>{typograph(title)}</h2>
        <p className={styles.lead}>{typograph(withFirstMeeting(text, firstMeeting))}</p>
        <ButtonLink href={pagePaths.contacts}>{ui.booking.full}</ButtonLink>
      </div>
    </Section>
  )
}

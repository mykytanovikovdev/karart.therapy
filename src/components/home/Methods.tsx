import Link from 'next/link'
import type { CSSProperties } from 'react'

import { ButtonLink } from '@/components/site/ButtonLink'
import { ui } from '@/content/ui.ru'
import { pagePaths } from '@/lib/paths'
import { typograph } from '@/lib/typograph'
import type { Method } from '@/payload-types'

import { Drawing } from './Drawing'
import styles from './Methods.module.scss'
import { LostScripts } from './thread/LostScripts'
import { Needle } from './thread/Needle'

/**
 * A list of directions. In motion it becomes a scene that stands still while the thread draws the
 * pictures one after another, see thread/motion.ts.
 */
export const Methods = ({ title, methods }: { title: string; methods: Method[] }) => (
  <section
    className={styles.section}
    style={{ '--count': methods.length } as CSSProperties}
    data-thread="methods"
  >
    <div className={styles.stage} data-thread="stage">
      <div className={styles.content} data-thread="stage-content">
        <h2>{typograph(title)}</h2>
        {methods.length > 1 && <Tabs methods={methods} />}
        {methods.map(({ id, title: name, slug, lead, linkText, theme }, index) => {
          const next = methods[index + 1]
          return (
            <article
              key={id}
              className={styles.method}
              data-thread="method"
              data-active={index === 0 || undefined}
            >
              <div className={styles.drawing}>
                <Drawing theme={theme} />
              </div>
              <div className={styles.words} data-thread="method-words">
                <h3>{typograph(name)}</h3>
                <p>{typograph(lead)}</p>
                <Link href={`${pagePaths['methods-page']}/${slug}`}>
                  {typograph(linkText || ui.home.aboutMethod(name))}
                </Link>
              </div>
              {next && (
                <button type="button" className={styles.next} data-thread="next">
                  <Arrow />
                  {ui.home.nextMethod(next.material)}
                </button>
              )}
            </article>
          )
        })}
        <div className={styles.all} data-thread="all-methods">
          <ButtonLink href={pagePaths['methods-page']}>{ui.home.allMethods}</ButtonLink>
        </div>
      </div>
      <svg className={styles.canvas} aria-hidden>
        <Needle />
      </svg>
    </div>
    <LostScripts />
  </section>
)

const Tabs = ({ methods }: { methods: Method[] }) => (
  <div className={styles.tabs}>
    {methods.map(({ id, title, material }) => (
      <button key={id} type="button" data-thread="tab">
        <span className={styles.track}>
          <span className={styles.bar} data-thread="bar" />
        </span>
        <span className={styles.long}>{typograph(title)}</span>
        <span className={styles.short}>{material}</span>
      </button>
    ))}
  </div>
)

const Arrow = () => (
  <span className={styles.arrow}>
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden>
      <path d="M8 2.5v10M3.5 8.5 8 13l4.5-4.5" />
    </svg>
  </span>
)

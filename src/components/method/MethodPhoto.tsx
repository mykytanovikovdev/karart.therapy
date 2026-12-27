import { Scrap } from '@/components/site/Scrap'
import { TornPhoto } from '@/components/site/TornPhoto'
import type { Media, Method } from '@/payload-types'

import { materials } from './materials'
import styles from './MethodPhoto.module.scss'

/** A piece of the material looks out from under a corner of the photo, on every page from another one. */
export const MethodPhoto = ({ theme, photo }: { theme: Method['theme']; photo: Media }) => (
  <div className={`${styles.block} ${styles[theme]}`}>
    <Scrap image={materials[theme].scrap} isLazy className={styles.scrap} />
    <TornPhoto
      photo={photo}
      tear={theme === 'photo' || theme === 'sand' || theme === 'cloth' ? 'wide-2' : 'wide-1'}
      sizes="(width >= 1040px) 500px, 100vw"
    />
  </div>
)

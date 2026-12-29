'use client'

import { useState, type MouseEvent, type ReactNode } from 'react'

import { ui } from '@/content/ui.ru'
import type { YouTubeVideo } from '@/lib/youtube'

import styles from './Video.module.scss'

interface VideoProps extends YouTubeVideo {
  caption?: string | null
  children: ReactNode
}

/** Nothing goes to YouTube before the tap: docs/event-pages.md. The children are the cover. */
export function Video({ id, isUpright, caption, children }: VideoProps) {
  const [isPlaying, setIsPlaying] = useState(false)

  const named = (name: string) => (caption ? `${name}: ${caption}` : name)
  const play = (event: MouseEvent) => {
    event.preventDefault()
    setIsPlaying(true)
  }

  return (
    <div className={`${styles.video} ${isUpright ? styles.upright : ''}`}>
      {isPlaying ? (
        <iframe
          ref={(player) => player?.focus()}
          src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&playsinline=1&rel=0`}
          title={named(ui.events.player)}
          allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
        />
      ) : (
        <>
          {children}
          <a
            href={`https://www.youtube.com/watch?v=${id}`}
            aria-label={named(ui.events.watch)}
            onClick={play}
          >
            <svg viewBox="0 0 24 28" aria-hidden>
              <path d="M2 2v24l21-12z" />
            </svg>
            <span>YouTube</span>
          </a>
        </>
      )}
    </div>
  )
}

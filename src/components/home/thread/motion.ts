import { createFollower } from './follower'
import { buildScene, reset, type Scene } from './scene'
import { clamp } from './schedule'

/** Pixels of the thread in a second while the page opens. */
const OPENING_SPEED = 330

/** Milliseconds without changes after which the page is measured again. */
const SETTLED = 160

/** A reader who has not scrolled further than this sees the opening. */
const NEAR_TOP = 40

/** Words of any length may come from the admin panel, and the scene is as high as the screen. */
function checkThatWordsFit(root: HTMLElement) {
  const words = root.querySelector('[data-thread="stage-content"]')
  if (words && words.scrollHeight > words.clientHeight) {
    throw new Error('The scene does not fit into this screen.')
  }
}

/**
 * The height of the screen for the scene. In Telegram and Instagram the bars of the browser change
 * every CSS unit of height in the middle of a swipe, and the page would jump under the finger. So on
 * a touch screen the scene keeps its first size and may only get lower, which does not move the page.
 */
function keepScreen(root: HTMLElement) {
  const section = root.querySelector<HTMLElement>('[data-thread="methods"]')
  const stage = root.querySelector<HTMLElement>('[data-thread="stage"]')
  const isTouch = matchMedia('(pointer: coarse)').matches
  let width = 0
  let height = 0

  const release = () => {
    section?.style.removeProperty('--scene-page')
    section?.style.removeProperty('--scene-screen')
  }
  const update = () => {
    if (!isTouch || innerWidth !== width) {
      width = innerWidth
      release()
      height = stage
        ? stage.offsetHeight + Number.parseFloat(getComputedStyle(stage).top)
        : innerHeight
      if (isTouch) section?.style.setProperty('--scene-page', `${height}px`)
      checkThatWordsFit(root)
    } else if (innerHeight < height && innerHeight > height * 0.75) {
      height = innerHeight
    }
    if (isTouch) section?.style.setProperty('--scene-screen', `${height}px`)
    return height
  }
  return { update, release }
}

/** Throws when the scene does not fit from the start, and calls `onStuck` when it stops fitting later. */
export function startMotion(root: HTMLElement, onStuck: () => void): () => void {
  const screen = keepScreen(root)
  let measured = ''
  let scene: Scene | undefined
  const follower = createFollower((position) => scene?.render(position))

  const build = () => {
    const height = screen.update()
    const size = [root.offsetWidth, root.offsetHeight, height].join()
    if (size === measured) return
    measured = size
    scene = buildScene(root, height)
    follower.refresh()
  }
  build()

  if (scene && scrollY <= NEAR_TOP) {
    follower.open(scene.start, clamp(scene.lengthAtTop / OPENING_SPEED, 0.6, 4) * 1000)
  } else {
    follower.jump(scrollY)
  }

  let settling = 0
  const buildLater = () => {
    clearTimeout(settling)
    settling = window.setTimeout(() => {
      try {
        build()
      } catch {
        onStuck()
      }
    }, SETTLED)
  }
  const observer = new ResizeObserver(buildLater)
  observer.observe(root)

  const goTo = (index: number) => {
    const turn = scene?.turns[index]
    if (turn) scrollTo({ top: (turn.ready + turn.leaving) / 2, behavior: 'smooth' })
  }
  const all = (name: string) => [...root.querySelectorAll<HTMLElement>(`[data-thread="${name}"]`)]
  const indexIn = (name: string, target: EventTarget | null) =>
    all(name).findIndex((element) => element.contains(target as Node))

  const listeners = new AbortController()
  const on = { signal: listeners.signal, passive: true }
  addEventListener(
    'scroll',
    () => {
      follower.follow(scrollY)
    },
    on,
  )
  addEventListener('resize', buildLater, on)
  root.addEventListener(
    'click',
    ({ target }) => {
      const tab = indexIn('tab', target)
      const next = indexIn('next', target)
      if (tab >= 0) goTo(tab)
      // The focus goes along, and the page follows it.
      if (next >= 0) {
        all('method')
          [next + 1]?.querySelector<HTMLElement>('a, button')
          ?.focus({ preventScroll: true })
      }
    },
    on,
  )
  root.addEventListener(
    'focusin',
    ({ target }) => {
      const words = [...all('method'), ...all('all-methods')]
      const hidden = words.findIndex(
        (element) => element.contains(target as Node) && !element.hasAttribute('data-active'),
      )
      if (hidden >= 0) goTo(Math.min(hidden, all('method').length - 1))
    },
    on,
  )

  return () => {
    listeners.abort()
    clearTimeout(settling)
    observer.disconnect()
    follower.stop()
    screen.release()
    reset(root)
  }
}

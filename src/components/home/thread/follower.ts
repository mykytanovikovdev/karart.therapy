/** Milliseconds in which the thread makes up about two thirds of its lag behind the scroll. */
const SOFTNESS = 110

/** A reader who has scrolled this far does not wait for the opening. */
const HAS_LEFT = 12

const ease = (share: number) => (1 - Math.cos(share * Math.PI)) / 2

/** Calls `render` with a scroll position that softly follows the real one. */
export function createFollower(render: (position: number) => void) {
  let position = 0
  let target = 0
  let frame = 0
  let previousTime: number | undefined
  let opening: { from: number; duration: number; elapsed: number } | undefined

  const tick = (time: number) => {
    const elapsed = time - (previousTime ?? time - 16)
    previousTime = time

    if (opening) {
      opening.elapsed += Math.min(elapsed, 50)
      const share = Math.min(1, opening.elapsed / opening.duration)
      position = opening.from * (1 - ease(share))
      if (share === 1) opening = undefined
    } else {
      position += (target - position) * (1 - Math.exp(-elapsed / SOFTNESS))
      if (Math.abs(target - position) < 0.3) position = target
    }
    render(position)

    if (opening || position !== target) {
      frame = requestAnimationFrame(tick)
    } else {
      frame = 0
      previousTime = undefined
    }
  }
  const wake = () => {
    frame ||= requestAnimationFrame(tick)
  }

  return {
    /** Draws the beginning by time: nobody has scrolled yet. */
    open(from: number, duration: number) {
      position = from
      opening = { from, duration, elapsed: 0 }
      wake()
    },
    follow(scroll: number) {
      const next = Math.max(0, scroll)
      // A reload, an anchor or the End key, not a swipe: the thread is there at once.
      if (Math.abs(next - target) > window.innerHeight) position = next
      target = next
      if (target > HAS_LEFT) opening = undefined
      wake()
    },
    jump(scroll: number) {
      position = target = Math.max(0, scroll)
      wake()
    },
    /** The page has been measured again. */
    refresh() {
      render(position)
    },
    stop() {
      cancelAnimationFrame(frame)
    },
  }
}

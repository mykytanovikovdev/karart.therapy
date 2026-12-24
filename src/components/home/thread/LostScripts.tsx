/** Milliseconds after which a reader no longer waits for the motion. */
const PATIENCE = 8000

const giveUp = `setTimeout(() => {
  const main = document.querySelector('main')
  if (main.querySelector('[data-thread="stage"]') && !main.dataset.motion) main.dataset.motion = 'off'
}, ${PATIENCE})`

/**
 * The scene is pinned by styles alone, so that the page does not jump when the script arrives. If the
 * script never does, this gives the list of directions back. It cannot be a part of the lost script.
 */
export const LostScripts = () => <script dangerouslySetInnerHTML={{ __html: giveUp }} />

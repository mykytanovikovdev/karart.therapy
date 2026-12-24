/** When the page moves. The same condition is `$motion` in styles/_mixins.scss, and a test compares them. */
export const MOTION =
  '(scripting: enabled) and (prefers-reduced-motion: no-preference) and ((orientation: portrait) or (height >= 560px))'

/** Its eye is at the zero point, and it looks to the right. */
export const NeedleShape = () => (
  <g transform="scale(1.2)" stroke="none">
    <path
      d="M-3,0C-3,-2.3 1,-2.5 4,-1.7L37,-.35L40,0L37,.35L4,1.7C1,2.5 -3,2.3 -3,0Z"
      fill="#5f6670"
    />
    <path d="M5,-1.1L35,-.3" stroke="#c9ced4" strokeWidth=".7" />
    <ellipse cx="1.4" rx="2.6" ry=".8" fill="#fff" />
  </g>
)

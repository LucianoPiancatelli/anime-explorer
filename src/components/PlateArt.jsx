/**
 * The drawing of a plate seen slightly from above, like on a belt. Purely decorative.
 * --plate colors it and --well its center (see .plate-art). The dashes on the rim are what
 * makes a turn visible: an ellipse looks the same at any angle.
 */
export default function PlateArt({ className = '' }) {
  return (
    <svg viewBox="0 0 200 90" aria-hidden="true" className={`plate-art ${className}`}>
      <path className="plate-side" d="M60 72v9c0 4 18 7 40 7s40-3 40-7v-9" />
      <path className="plate-side" d="M2 38c4 24 46 42 98 42s94-18 98-42z" />
      <ellipse className="plate-rim" cx="100" cy="38" rx="98" ry="36" />
      <ellipse className="plate-pattern" cx="100" cy="38" rx="88" ry="31.5" pathLength="240" />
      <ellipse className="plate-well" cx="100" cy="39" rx="78" ry="27" />
    </svg>
  )
}

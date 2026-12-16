/**
 * A real <select>, so keyboard and screen readers keep working. Browsers with customizable
 * selects show the styled, animated list (see .select in index.css); the rest, their own.
 * `columns` lays the options out in a grid: long lists (genres, years) need less scrolling.
 */
export default function Select({ columns = 1, className = '', children, ...props }) {
  return (
    <select {...props} style={{ '--columns': columns }} className={`field select ${className}`}>
      {children}
    </select>
  )
}

/**
 * The belt draws its titles three times in a row and the person sees the middle copy.
 * Half a copy before running out on either side, the position jumps one whole copy:
 * the picture is the same, so the jump cannot be seen and the belt never ends.
 */
export const LOOP_COPIES = 3

export function wrapPosition(position, copyWidth) {
  if (copyWidth <= 0) return position
  const start = copyWidth / 2
  return start + ((((position - start) % copyWidth) + copyWidth) % copyWidth)
}

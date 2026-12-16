/** Each status has its own plate color (see @theme). Without a status the plate stays white. */
export function plateStyle(status) {
  return status ? { '--plate': `var(--color-${status.toLowerCase()})` } : undefined
}

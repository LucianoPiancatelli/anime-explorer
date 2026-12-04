const ERROR_MESSAGES = {
  network: 'No pudimos conectarnos con AniList. Revisá tu conexión.',
  'not-found': 'Este título no está disponible.',
}

export function errorMessage(error) {
  if (error?.kind === 'rate-limit') {
    const wait = error.retryAfter ? `${error.retryAfter} segundos` : 'un minuto'
    return `Hiciste muchas búsquedas seguidas, probá de nuevo en ${wait}.`
  }
  return ERROR_MESSAGES[error?.kind] ?? 'Algo salió mal al consultar AniList.'
}

export default function StatusMessage({ kind, error, onRetry, children }) {
  if (kind === 'loading') {
    return <p className="py-8 text-center text-muted">{children ?? 'Cargando…'}</p>
  }

  if (kind === 'empty') {
    return <p className="py-8 text-center text-muted">{children}</p>
  }

  return (
    <div role="alert" className="rounded-lg border border-border bg-surface p-6 text-center">
      <p className="text-danger">{errorMessage(error)}</p>
      {onRetry && error?.kind !== 'not-found' && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-4 rounded-md bg-accent px-4 py-2 font-medium text-accent-ink hover:brightness-110"
        >
          Reintentar
        </button>
      )}
      {children}
    </div>
  )
}

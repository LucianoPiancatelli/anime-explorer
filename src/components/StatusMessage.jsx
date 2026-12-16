const ERROR_MESSAGES = {
  network: 'No pudimos conectarnos con AniList. Revisá tu conexión.',
  'not-found': 'Este título no está disponible.',
}

function errorMessage(error) {
  if (error?.kind === 'rate-limit') {
    const wait = error.retryAfter ? `${error.retryAfter} segundos` : 'un minuto'
    return `Hiciste muchas búsquedas seguidas, probá de nuevo en ${wait}.`
  }
  return ERROR_MESSAGES[error?.kind] ?? 'Algo salió mal al consultar AniList.'
}

export default function StatusMessage({ kind, error, onRetry, children }) {
  if (kind === 'loading') {
    /* As tall as the screen, so the footer does not jump when the content arrives. */
    return <p className="min-h-svh py-8 text-lg font-bold">{children ?? 'Cargando…'}</p>
  }

  if (kind === 'empty') {
    return <div className="max-w-prose text-lg">{children}</div>
  }

  return (
    <div role="alert" className="max-w-2xl border-l-8 border-danger bg-paper p-6">
      <p className="text-lg font-bold text-danger">{errorMessage(error)}</p>
      {onRetry && error?.kind !== 'not-found' && (
        <button
          type="button"
          onClick={onRetry}
          className="button button-primary mt-4"
        >
          Reintentar
        </button>
      )}
      {children}
    </div>
  )
}
